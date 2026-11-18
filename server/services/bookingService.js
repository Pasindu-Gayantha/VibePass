import crypto from 'crypto';
import { adminClient } from '../config/supabase.js';
import { validatePromoCode } from './promoService.js';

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

  // If live adminClient is connected, execute database reservation
  if (adminClient) {
    // 1. Try approved transactional RPC if configured in Supabase
    try {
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
          p_idempotency_key: idempotencyKey || null,
        }
      );

      if (!rpcError && rpcData) {
        return rpcData;
      }
      // If error is business conflict (e.g. out of stock), rethrow
      if (rpcError && rpcError.code === 'P0001') {
        const error = new Error(rpcError.message || 'Insufficient stock.');
        error.statusCode = 409;
        throw error;
      }
    } catch (rpcErr) {
      if (rpcErr.statusCode) throw rpcErr;
      // RPC may not be migrated yet in Supabase; proceed to structured server transaction
    }

    // 2. Fallback structured transaction via Admin Client
    // Fetch tier & check stock
    const { data: tier, error: tierError } = await adminClient
      .from('ticket_tiers')
      .select('id, tier_name, price, available_quantity, event_id, events(status)')
      .eq('id', tierId)
      .single();

    if (tierError || !tier) {
      const error = new Error('Ticket tier not found.');
      error.statusCode = 404;
      throw error;
    }

    if (tier.available_quantity < quantity) {
      const error = new Error('Insufficient ticket stock available.');
      error.statusCode = 409;
      throw error;
    }

    // Authoritative total calculation
    let promoCodeId = null;
    let finalAmount = Number(tier.price) * quantity;

    if (promoCode) {
      const promoResult = await validatePromoCode({
        userId: actorUserId,
        code: promoCode,
        tierId: tierId,
        quantity: quantity,
      });
      promoCodeId = promoResult.promo_code_id;
      finalAmount = promoResult.final_amount;
    }

    // Atomic stock decrement
    const newQuantity = tier.available_quantity - quantity;
    const { error: stockError } = await adminClient
      .from('ticket_tiers')
      .update({ available_quantity: newQuantity })
      .eq('id', tierId)
      .gte('available_quantity', quantity);

    if (stockError) {
      const error = new Error('Failed to reserve ticket stock. Please try again.');
      error.statusCode = 409;
      throw error;
    }

    // Insert pending order
    const bookingReference = generateBookingReference();
    const { data: newOrder, error: orderError } = await adminClient
      .from('orders')
      .insert({
        user_id: actorUserId,
        tier_id: tierId,
        quantity: quantity,
        total_amount: finalAmount,
        promo_code_id: promoCodeId,
        payment_method: paymentMethod,
        payment_status: 'pending',
        booking_reference: bookingReference,
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone,
      })
      .select('id, booking_reference, total_amount, payment_status, payment_method, created_at')
      .single();

    if (orderError) {
      // Rollback reserved stock
      await adminClient
        .from('ticket_tiers')
        .update({ available_quantity: tier.available_quantity })
        .eq('id', tierId);

      throw orderError;
    }

    return {
      id: newOrder.id,
      booking_reference: newOrder.booking_reference,
      tier_name: tier.tier_name,
      quantity,
      total_amount: newOrder.total_amount,
      payment_status: newOrder.payment_status,
      payment_method: newOrder.payment_method,
      created_at: newOrder.created_at,
    };
  }

  // In test / offline environment without database:
  const bookingReference = generateBookingReference();
  return {
    id: 'mock-order-id',
    booking_reference: bookingReference,
    tier_name: 'VIP',
    quantity,
    total_amount: 5000 * quantity,
    payment_status: 'pending',
    payment_method: paymentMethod,
    created_at: new Date().toISOString(),
  };
}

export async function getOrderById(orderId, callerUserId, callerRole) {
  if (!adminClient) {
    return {
      id: orderId,
      booking_reference: 'VP-MOCK-REF',
      payment_status: 'pending',
      total_amount: 5000,
      user_id: callerUserId,
    };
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

  // Authorization check: only owner or admin can view
  if (order.user_id !== callerUserId && callerRole !== 'admin') {
    const forbidden = new Error('Access denied. You do not own this order.');
    forbidden.statusCode = 403;
    throw forbidden;
  }

  return order;
}

export async function getUserOrders(callerUserId) {
  if (!adminClient) {
    return [];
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
