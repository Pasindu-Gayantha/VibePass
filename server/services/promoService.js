import { adminClient } from '../config/supabase.js';

export function isWeekendInColombo(dateString) {
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return false;
  const colomboDayStr = d.toLocaleDateString('en-US', {
    timeZone: 'Asia/Colombo',
    weekday: 'short',
  });
  return colomboDayStr === 'Sat' || colomboDayStr === 'Sun';
}

export async function validatePromoCode({ userId, code, tierId, quantity }) {
  const cleanCode = code.trim().toUpperCase();

  // Known approved promo codes contract
  const allowedCodes = ['WELCOME20', 'WEEKEND10'];
  if (!allowedCodes.includes(cleanCode)) {
    const error = new Error(`Promo code "${cleanCode}" is invalid.`);
    error.statusCode = 400;
    throw error;
  }

  if (!adminClient) {
    const error = new Error('Database service unavailable. Privileged database client not configured.');
    error.statusCode = 503;
    throw error;
  }

  // 1. Check promo_codes table
  const { data: promoData, error: promoError } = await adminClient
    .from('promo_codes')
    .select('id, code, discount_percent, is_active')
    .eq('code', cleanCode)
    .maybeSingle();

  if (promoError) throw promoError;
  if (!promoData) {
    const error = new Error(`Promo code "${cleanCode}" not found.`);
    error.statusCode = 400;
    throw error;
  }
  if (!promoData.is_active) {
    const error = new Error(`Promo code "${cleanCode}" is currently inactive.`);
    error.statusCode = 400;
    throw error;
  }

  // 2. Fetch tier and event
  const { data: tierData, error: tierError } = await adminClient
    .from('ticket_tiers')
    .select(`
      id,
      price,
      tier_name,
      available_quantity,
      events (
        id,
        title,
        event_date,
        status
      )
    `)
    .eq('id', tierId)
    .single();

  if (tierError || !tierData) {
    const error = new Error('Ticket tier not found.');
    error.statusCode = 404;
    throw error;
  }

  if (tierData.events?.status !== 'published') {
    const error = new Error('Event is not published for booking.');
    error.statusCode = 400;
    throw error;
  }

  // 3. Rule for WELCOME20: First booking only (no prior demo_paid or active pending bookings)
  if (cleanCode === 'WELCOME20') {
    if (userId) {
      const { data: existingOrders, error: ordersError } = await adminClient
        .from('orders')
        .select('id')
        .eq('user_id', userId)
        .in('payment_status', ['demo_paid', 'pending']);

      if (ordersError) throw ordersError;
      if (existingOrders && existingOrders.length > 0) {
        const error = new Error(
          'WELCOME20 is only valid for your first successful booking and cannot be applied with active reservations.'
        );
        error.statusCode = 400;
        throw error;
      }
    }
  }

  // 4. Rule for WEEKEND10: Sri Lanka weekend events only & single active/paid redemption per account
  if (cleanCode === 'WEEKEND10') {
    if (!tierData.events?.event_date || !isWeekendInColombo(tierData.events.event_date)) {
      const error = new Error(
        'WEEKEND10 is only valid for events taking place on a Saturday or Sunday (Asia/Colombo).'
      );
      error.statusCode = 400;
      throw error;
    }

    if (userId) {
      const { data: existingClaim, error: claimError } = await adminClient
        .from('orders')
        .select('id')
        .eq('user_id', userId)
        .eq('promo_code_id', promoData.id)
        .in('payment_status', ['demo_paid', 'pending'])
        .maybeSingle();

      if (claimError) throw claimError;
      if (existingClaim) {
        const error = new Error(
          'WEEKEND10 has already been redeemed or is currently reserved on this account.'
        );
        error.statusCode = 400;
        throw error;
      }
    }
  }

  // Authoritative server calculations
  const discountPercent = promoData.discount_percent;
  const originalAmount = Number(tierData.price) * Number(quantity);
  const discountAmount = Math.round((originalAmount * discountPercent) / 100);
  const finalAmount = originalAmount - discountAmount;

  return {
    code: cleanCode,
    promo_code_id: promoData.id,
    discount_percent: discountPercent,
    original_amount: originalAmount,
    discount_amount: discountAmount,
    final_amount: finalAmount,
  };
}

export async function getAttendeePromoStatus(userId) {
  if (!adminClient) {
    const error = new Error('Database service unavailable.');
    error.statusCode = 503;
    throw error;
  }

  // Check paid and pending orders
  const { data: activeOrders, error: orderError } = await adminClient
    .from('orders')
    .select('id, promo_code_id, payment_status')
    .eq('user_id', userId)
    .in('payment_status', ['demo_paid', 'pending']);

  if (orderError) throw orderError;

  const hasOrders = activeOrders && activeOrders.length > 0;

  // Check if weekend promo was used
  const { data: weekendPromo } = await adminClient
    .from('promo_codes')
    .select('id')
    .eq('code', 'WEEKEND10')
    .maybeSingle();

  const usedWeekend =
    weekendPromo && activeOrders?.some((o) => o.promo_code_id === weekendPromo.id);

  return {
    welcome20_eligible: !hasOrders,
    weekend10_eligible: !usedWeekend,
  };
}
