import { adminClient } from '../config/supabase.js';

export async function getAttendeeTickets(callerUserId) {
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

  const { data, error } = await adminClient
    .from('issued_tickets')
    .select(`
      id,
      ticket_hash,
      is_checked_in,
      created_at,
      orders!inner (
        id,
        booking_reference,
        payment_status,
        user_id,
        customer_name,
        customer_email,
        created_at
      ),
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
    .eq('orders.user_id', callerUserId)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return data || [];
}

export async function checkInTicket(ticketHash, callerRole, callerUserId) {
  if (callerRole !== 'admin' && callerRole !== 'organizer') {
    const error = new Error('Forbidden. Only admin or organizer can check in tickets.');
    error.statusCode = 403;
    throw error;
  }

  if (!ticketHash || typeof ticketHash !== 'string' || !ticketHash.trim()) {
    const error = new Error('Ticket hash is required.');
    error.statusCode = 400;
    throw error;
  }

  if (!adminClient) {
    const error = new Error('Database service unavailable.');
    error.statusCode = 503;
    throw error;
  }

  const cleanHash = ticketHash.trim();

  // 1. Try atomic database check-in RPC if installed
  try {
    const { data: rpcData, error: rpcError } = await adminClient.rpc('check_in_vibepass_ticket', {
      p_ticket_hash: cleanHash,
      p_caller_user_id: callerUserId || null,
    });

    if (!rpcError && rpcData) {
      return rpcData;
    }

    if (rpcError && rpcError.code === 'P0001') {
      const error = new Error(rpcError.message || 'Check-in failed.');
      error.statusCode = rpcError.message?.toLowerCase().includes('not found') ? 404 : 409;
      throw error;
    }
  } catch (rpcErr) {
    if (rpcErr.statusCode) throw rpcErr;
  }

  // 2. Structured query and atomic compare-and-swap
  const { data: ticket, error: fetchError } = await adminClient
    .from('issued_tickets')
    .select(`
      id,
      ticket_hash,
      is_checked_in,
      orders (
        id,
        booking_reference,
        payment_status,
        customer_name,
        customer_email
      ),
      ticket_tiers (
        tier_name,
        events (
          title,
          venue,
          event_date
        )
      )
    `)
    .eq('ticket_hash', cleanHash)
    .maybeSingle();

  if (fetchError || !ticket) {
    const error = new Error('Ticket not found.');
    error.statusCode = 404;
    throw error;
  }

  if (ticket.is_checked_in) {
    const error = new Error('Ticket has already been checked in. Entry denied.');
    error.statusCode = 409;
    throw error;
  }

  if (ticket.orders?.payment_status !== 'demo_paid') {
    const error = new Error('Cannot check in ticket for unpaid or cancelled order.');
    error.statusCode = 400;
    throw error;
  }

  // Atomic update: only update if is_checked_in is still false at execution time
  const { data: updatedRows, error: updateError } = await adminClient
    .from('issued_tickets')
    .update({ is_checked_in: true })
    .eq('id', ticket.id)
    .eq('is_checked_in', false)
    .select('id');

  if (updateError) {
    throw updateError;
  }

  // If 0 rows were updated, a concurrent request already checked this ticket in
  if (!updatedRows || updatedRows.length === 0) {
    const conflict = new Error('Ticket has already been checked in concurrently. Entry denied.');
    conflict.statusCode = 409;
    throw conflict;
  }

  return {
    success: true,
    message: 'Ticket successfully checked in! Entry approved.',
    ticket: {
      id: ticket.id,
      ticket_hash: ticket.ticket_hash,
      is_checked_in: true,
      attendee: ticket.orders?.customer_name,
      event: ticket.ticket_tiers?.events?.title,
      tier: ticket.ticket_tiers?.tier_name,
    },
  };
}
