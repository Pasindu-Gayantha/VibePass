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

  // Fetch ticket tier and associated event
  let tier = null;
  let event = null;
  let promoRow = null;

  if (adminClient) {
    // Check promo_codes table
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
    promoRow = promoData;

    // Fetch tier and event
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

    tier = tierData;
    event = tierData.events;
  } else {
    // Fallback mock tier for isolated unit testing
    tier = { price: 1000, tier_name: 'General', available_quantity: 10 };
    event = { event_date: '2026-11-21T18:00:00Z', status: 'published' };
    promoRow = {
      id: 'mock-promo-id',
      code: cleanCode,
      discount_percent: cleanCode === 'WELCOME20' ? 20 : 10,
      is_active: true,
    };
  }

  const discountPercent = promoRow.discount_percent;

  // Specific rule for WELCOME20: First successful booking only
  if (cleanCode === 'WELCOME20') {
    if (adminClient && userId) {
      const { data: existingPaidOrders, error: ordersError } = await adminClient
        .from('orders')
        .select('id')
        .eq('user_id', userId)
        .eq('payment_status', 'demo_paid');

      if (ordersError) throw ordersError;
      if (existingPaidOrders && existingPaidOrders.length > 0) {
        const error = new Error(
          'WELCOME20 is only valid for your first successful booking.'
        );
        error.statusCode = 400;
        throw error;
      }
    }
  }

  // Specific rule for WEEKEND10: Weekend events only & once per account
  if (cleanCode === 'WEEKEND10') {
    if (event?.event_date && !isWeekendInColombo(event.event_date)) {
      const error = new Error(
        'WEEKEND10 is only valid for events taking place on a Saturday or Sunday (Asia/Colombo).'
      );
      error.statusCode = 400;
      throw error;
    }

    if (adminClient && userId && promoRow?.id) {
      const { data: existingClaim, error: claimError } = await adminClient
        .from('orders')
        .select('id')
        .eq('user_id', userId)
        .eq('promo_code_id', promoRow.id)
        .eq('payment_status', 'demo_paid')
        .maybeSingle();

      if (claimError) throw claimError;
      if (existingClaim) {
        const error = new Error(
          'WEEKEND10 has already been redeemed on this account.'
        );
        error.statusCode = 400;
        throw error;
      }
    }
  }

  // Authoritative calculations
  const originalAmount = Number(tier.price) * Number(quantity);
  const discountAmount = Math.round((originalAmount * discountPercent) / 100);
  const finalAmount = originalAmount - discountAmount;

  return {
    code: cleanCode,
    promo_code_id: promoRow.id,
    discount_percent: discountPercent,
    original_amount: originalAmount,
    discount_amount: discountAmount,
    final_amount: finalAmount,
  };
}

export async function getAttendeePromoStatus(userId) {
  if (!adminClient || !userId) {
    return {
      welcome20_eligible: true,
      weekend10_eligible: true,
    };
  }

  // Check paid orders count
  const { data: paidOrders, error: orderError } = await adminClient
    .from('orders')
    .select('id, promo_code_id')
    .eq('user_id', userId)
    .eq('payment_status', 'demo_paid');

  if (orderError) throw orderError;

  const hasPaidOrder = paidOrders && paidOrders.length > 0;

  // Check if weekend promo was already used
  const { data: weekendPromo } = await adminClient
    .from('promo_codes')
    .select('id')
    .eq('code', 'WEEKEND10')
    .maybeSingle();

  const usedWeekend =
    weekendPromo && paidOrders?.some((o) => o.promo_code_id === weekendPromo.id);

  return {
    welcome20_eligible: !hasPaidOrder,
    weekend10_eligible: !usedWeekend,
  };
}
