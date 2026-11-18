import crypto from 'crypto';
import { adminClient } from '../config/supabase.js';

export function generateTicketHash() {
  return crypto.randomBytes(16).toString('hex');
}

export async function verifyDemoPayment({ callerUserId, bookingReference, orderId }) {
  if (!callerUserId) {
    const error = new Error('Authentication required.');
    error.statusCode = 401;
    throw error;
  }

  // Live database execution via adminClient
  if (adminClient) {
    // 1. Try approved transactional RPC if available in database
    try {
      const { data: rpcData, error: rpcError } = await adminClient.rpc(
        'complete_vibepass_demo_payment',
        {
          p_order_id: orderId || null,
          p_booking_reference: bookingReference || null,
          p_actor_user_id: callerUserId,
        }
      );

      if (!rpcError && rpcData) {
        return rpcData;
      }
    } catch {
      // RPC may not be migrated yet, fallback to server-orchestrated idempotent transaction
    }

    // 2. Fetch order
    let query = adminClient
      .from('orders')
      .select(`
        id,
        booking_reference,
        user_id,
        tier_id,
        quantity,
        total_amount,
        payment_status,
        payment_method,
        ticket_tiers (
          id,
          tier_name,
          events (
            id,
            title,
            venue,
            event_date,
            banner_url
          )
        )
      `);

    if (bookingReference) {
      query = query.eq('booking_reference', bookingReference.trim().toUpperCase());
    } else if (orderId) {
      query = query.eq('id', orderId);
    }

    const { data: order, error: orderError } = await query.maybeSingle();

    if (orderError || !order) {
      const error = new Error('Order not found.');
      error.statusCode = 404;
      throw error;
    }

    // Authorization check: only order owner can verify payment
    if (order.user_id !== callerUserId) {
      const error = new Error('Access denied. You do not own this order.');
      error.statusCode = 403;
      throw error;
    }

    // IDEMPOTENCY: If order was already paid, return existing tickets without duplicating
    if (order.payment_status === 'demo_paid') {
      const { data: existingTickets } = await adminClient
        .from('issued_tickets')
        .select('id, ticket_hash, is_checked_in, created_at')
        .eq('order_id', order.id);

      return {
        already_verified: true,
        order_id: order.id,
        booking_reference: order.booking_reference,
        payment_status: 'demo_paid',
        payment_method: order.payment_method,
        quantity: order.quantity,
        total_amount: order.total_amount,
        tickets: existingTickets || [],
      };
    }

    if (order.payment_status === 'cancelled' || order.payment_status === 'failed') {
      const error = new Error(
        `Cannot verify payment for an order with status "${order.payment_status}".`
      );
      error.statusCode = 400;
      throw error;
    }

    // Transition order to demo_paid
    const { error: updateError } = await adminClient
      .from('orders')
      .update({ payment_status: 'demo_paid' })
      .eq('id', order.id)
      .eq('payment_status', 'pending');

    if (updateError) {
      throw updateError;
    }

    // Generate unique tickets for the purchased quantity
    const ticketInserts = [];
    for (let i = 0; i < order.quantity; i++) {
      ticketInserts.push({
        order_id: order.id,
        tier_id: order.tier_id,
        ticket_hash: generateTicketHash(),
        is_checked_in: false,
      });
    }

    const { data: issuedTickets, error: ticketError } = await adminClient
      .from('issued_tickets')
      .insert(ticketInserts)
      .select('id, ticket_hash, is_checked_in, created_at');

    if (ticketError) {
      throw ticketError;
    }

    return {
      already_verified: false,
      order_id: order.id,
      booking_reference: order.booking_reference,
      payment_status: 'demo_paid',
      payment_method: order.payment_method,
      quantity: order.quantity,
      total_amount: order.total_amount,
      tickets: issuedTickets || ticketInserts,
    };
  }

  // Offline / isolated testing fallback
  const mockTickets = [];
  for (let i = 0; i < 2; i++) {
    mockTickets.push({
      id: `ticket-${i + 1}`,
      ticket_hash: generateTicketHash(),
      is_checked_in: false,
      created_at: new Date().toISOString(),
    });
  }

  return {
    already_verified: false,
    order_id: orderId || 'mock-order-id',
    booking_reference: bookingReference || 'VP-MOCK-REF',
    payment_status: 'demo_paid',
    payment_method: 'credit_debit_card',
    quantity: 2,
    total_amount: 5000,
    tickets: mockTickets,
  };
}
