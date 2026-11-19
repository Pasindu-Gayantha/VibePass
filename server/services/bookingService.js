import crypto from 'crypto';
import { adminClient } from '../config/supabase.js';

export function generateBookingReference() {
  const timePart = Date.now().toString(36).toUpperCase();
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `VP-${timePart}-${randomPart}`;
}

export async function createOrder({
  actorUserId,
  tierId,
  quantity,
  customerName,
  customerEmail,
  customerPhone,
  paymentMethod,
  promoCode,
  idempotencyKey,
}) {
  if (!actorUserId) {
    const error = new Error('Authenticated user required.');
    error.statusCode = 401;
    throw error;
  }

  if (!adminClient) {
    const error = new Error('Database service unavailable. Privileged database client not configured.');
    error.statusCode = 503;
    throw error;
  }

  // Legacy frontend callers may not send an idempotency key yet.
  // A caller-provided stable key is still required for reliable retry deduplication.
  const effectiveIdempotencyKey = idempotencyKey?.trim() || crypto.randomUUID();

  // Execute atomic transactional database reservation via approved RPC
  const { data: rpcData, error: rpcError } = await adminClient.rpc(
    'reserve_vibepass_order',
    {
      p_actor_user_id: actorUserId,
      p_tier_id: tierId,
      p_quantity: quantity,
      p_customer_name: customerName,
      p_customer_email: customerEmail,
      p_customer_phone: customerPhone,
      p_payment_method: paymentMethod,
      p_promo_code: promoCode || null,
      p_idempotency_key: effectiveIdempotencyKey,
    }
  );

  if (rpcError) {
    // If business logic conflict raised in RPC (stock limit, promo violation, bounds)
    if (rpcError.code === 'P0001') {
      const error = new Error(rpcError.message || 'Booking conflict.');
      error.statusCode = rpcError.message?.toLowerCase().includes('stock') ? 409 : 400;
      throw error;
    }

    // Caller authorization mismatch raised in RPC
    if (rpcError.code === '42501') {
      const error = new Error('Unauthorized booking request.');
      error.statusCode = 403;
      throw error;
    }

    // If RPC function is not found in database (Postgres error 42883)
    if (rpcError.code === '42883') {
      const error = new Error(
        'Atomic reservation procedure (reserve_vibepass_order) is required but not installed in database.'
      );
      error.statusCode = 503;
      throw error;
    }

    const error = new Error(rpcError.message || 'Database reservation failed.');
    error.statusCode = 500;
    throw error;
  }

  if (!rpcData) {
    const error = new Error('Failed to reserve order. No response received from database.');
    error.statusCode = 500;
    throw error;
  }

  return rpcData;
}

export async function getOrderById(orderId, callerUserId, callerRole) {
  if (!adminClient) {
    const error = new Error('Database service unavailable.');
    error.statusCode = 503;
    throw error;
  }

  const { data: order, error } = await adminClient
    .from('orders')
    .select(`
      id,
      booking_reference,
      quantity,
      total_amount,
      payment_method,
      payment_status,
      customer_name,
      customer_email,
      customer_phone,
      created_at,
      user_id,
      ticket_tiers (
        id,
        tier_name,
        price,
        events (
          id,
          title,
          venue,
          event_date,
          banner_url
        )
      )
    `)
    .eq('id', orderId)
    .single();

  if (error || !order) {
    const notFound = new Error('Order not found.');
    notFound.statusCode = 404;
    throw notFound;
  }

  // Resolve caller role from database if not attached by previous middleware
  let effectiveRole = callerRole;
  if (!effectiveRole || effectiveRole === 'attendee') {
    const { data: profile } = await adminClient
      .from('user_profiles')
      .select('role')
      .eq('id', callerUserId)
      .maybeSingle();

    if (profile?.role) {
      effectiveRole = profile.role;
    }
  }

  // Authorization check: strictly order owner or admin
  if (order.user_id !== callerUserId && effectiveRole !== 'admin') {
    const forbidden = new Error('Access denied. You do not own this order.');
    forbidden.statusCode = 403;
    throw forbidden;
  }

  return order;
}

export async function getUserOrders(callerUserId) {
  if (!adminClient) {
    const error = new Error('Database service unavailable.');
    error.statusCode = 503;
    throw error;
  }

  const { data, error } = await adminClient
    .from('orders')
    .select(`
      id,
      booking_reference,
      quantity,
      total_amount,
      payment_method,
      payment_status,
      created_at,
      ticket_tiers (
        id,
        tier_name,
        price,
        events (
          id,
          title,
          venue,
          event_date,
          banner_url
        )
      )
    `)
    .eq('user_id', callerUserId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}


// Release a pending order through a single database transaction.
// The trusted RPC verifies ownership and restores stock at most once.
export async function cancelPendingOrder({ orderId, callerUserId }) {
  if (!callerUserId) {
    const error = new Error('Authentication required.');
    error.statusCode = 401;
    throw error;
  }
  if (!adminClient) {
    const error = new Error('Database service unavailable.');
    error.statusCode = 503;
    throw error;
  }
  const { data, error: rpcError } = await adminClient.rpc(
    'release_vibepass_pending_order',
    { p_order_id: orderId, p_actor_user_id: callerUserId, p_expiry_only: false },
  );
  if (rpcError) {
    const error = new Error(rpcError.message || 'Unable to cancel pending order.');
    error.statusCode = rpcError.code === '42501' ? 403
      : rpcError.code === '42883' ? 503
      : rpcError.code === 'P0001' ? 400 : 500;
    throw error;
  }
  return data;
}
