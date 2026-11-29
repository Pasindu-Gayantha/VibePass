
import { adminClient } from '../config/supabase.js';

const ALLOWED_CODES = ['WELCOME20', 'WEEKEND10'];

function promoError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export function isWeekendInColombo(dateString) {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return false;
  }

  const day = date.toLocaleDateString('en-US', {
    timeZone: 'Asia/Colombo',
    weekday: 'short',
  });

  return day === 'Sat' || day === 'Sun';
}

export async function validatePromoCode({
  userId,
  code,
  tierId,
  quantity,
}) {
  const cleanCode = String(code || '').trim().toUpperCase();

  // Only approved VibePass promo codes
  if (!ALLOWED_CODES.includes(cleanCode)) {
    throw promoError(`Promo code "${cleanCode}" is invalid.`);
  }

  if (!adminClient) {
    throw promoError(
      'Database service unavailable. Privileged database client not configured.',
      503
    );
  }

  const ticketQuantity = Number(quantity);

  if (
    !Number.isInteger(ticketQuantity) ||
    ticketQuantity < 1 ||
    ticketQuantity > 10
  ) {
    throw promoError('Please select between 1 and 10 tickets.');
  }

  // 1. Load promo details
  const { data: promoData, error: promoQueryError } =
    await adminClient
      .from('promo_codes')
      .select('id, code, discount_percent, is_active')
      .eq('code', cleanCode)
      .maybeSingle();

  if (promoQueryError) throw promoQueryError;

  if (!promoData) {
    throw promoError(`Promo code "${cleanCode}" not found.`);
  }

  if (!promoData.is_active) {
    throw promoError(
      `Promo code "${cleanCode}" is currently inactive.`
    );
  }

  // 2. Load ticket tier and event
  const { data: tierData, error: tierError } =
    await adminClient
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
    throw promoError('Ticket tier not found.', 404);
  }

  if (tierData.events?.status !== 'published') {
    throw promoError('Event is not published for booking.');
  }

  if (Number(tierData.available_quantity) < ticketQuantity) {
    throw promoError(
      'Not enough tickets are available for this booking.'
    );
  }

  // 3. WELCOME20: first successful booking only.
  // An existing pending reservation temporarily blocks it.
  if (cleanCode === 'WELCOME20' && userId) {
    const { data: existingOrders, error: ordersError } =
      await adminClient
        .from('orders')
        .select('id, payment_status')
        .eq('user_id', userId)
        .in('payment_status', ['demo_paid', 'pending']);

    if (ordersError) throw ordersError;

    if ((existingOrders || []).length > 0) {
      throw promoError(
        'WELCOME20 is only valid for your first booking. You already have a successful booking or active reservation.'
      );
    }
  }

  // 4. WEEKEND10: Saturday/Sunday in Sri Lanka.
  // Only one successful or actively reserved use per account.
  if (cleanCode === 'WEEKEND10') {
    if (
      !tierData.events?.event_date ||
      !isWeekendInColombo(tierData.events.event_date)
    ) {
      throw promoError(
        'WEEKEND10 is only valid for events taking place on Saturday or Sunday (Asia/Colombo).'
      );
    }

    if (userId) {
      const { data: existingClaims, error: claimError } =
        await adminClient
          .from('orders')
          .select('id')
          .eq('user_id', userId)
          .eq('promo_code_id', promoData.id)
          .in('payment_status', ['demo_paid', 'pending']);

      if (claimError) throw claimError;

      if ((existingClaims || []).length > 0) {
        throw promoError(
          'WEEKEND10 has already been redeemed or is currently reserved on this account.'
        );
      }
    }
  }

  // 5. Backend discount calculation
  const discountPercent = Number(promoData.discount_percent);
  const ticketPrice = Number(tierData.price);

  if (
    !Number.isFinite(discountPercent) ||
    discountPercent < 0 ||
    discountPercent > 100 ||
    !Number.isFinite(ticketPrice) ||
    ticketPrice < 0
  ) {
    throw promoError('Promo pricing is currently unavailable.', 503);
  }

  const originalAmount = ticketPrice * ticketQuantity;

  const discountAmount = Math.round(
    (originalAmount * discountPercent) / 100
  );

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
    throw promoError('Database service unavailable.', 503);
  }

  // 1. Get successful and pending bookings
  const { data: orders, error: orderError } =
    await adminClient
      .from('orders')
      .select('promo_code_id, payment_status')
      .eq('user_id', userId)
      .in('payment_status', ['demo_paid', 'pending']);

  if (orderError) throw orderError;

  // 2. Get current promo codes
  const { data: promos, error: promoQueryError } =
    await adminClient
      .from('promo_codes')
      .select('id, code, is_active')
      .in('code', ALLOWED_CODES);

  if (promoQueryError) throw promoQueryError;

  const allOrders = orders || [];
  const allPromos = promos || [];

  const welcome = allPromos.find(
    (promo) => promo.code === 'WELCOME20'
  );

  const weekend = allPromos.find(
    (promo) => promo.code === 'WEEKEND10'
  );

  // WELCOME20 is unavailable after ANY successful booking.
  const hasPaidBooking = allOrders.some(
    (order) => order.payment_status === 'demo_paid'
  );

  const hasPendingBooking = allOrders.some(
    (order) => order.payment_status === 'pending'
  );

  // WEEKEND10 is claimed only after successful payment.
  const weekendClaimed = allOrders.some(
    (order) =>
      order.payment_status === 'demo_paid' &&
      order.promo_code_id === weekend?.id
  );

  const weekendReserved = allOrders.some(
    (order) =>
      order.payment_status === 'pending' &&
      order.promo_code_id === weekend?.id
  );

  return {
    // Keep existing response fields for frontend compatibility
    welcome20_eligible:
      Boolean(welcome?.is_active) &&
      !hasPaidBooking &&
      !hasPendingBooking,

    weekend10_eligible:
      Boolean(weekend?.is_active) &&
      !weekendClaimed &&
      !weekendReserved,

    // New fields for Offers page
    welcome20_claimed: hasPaidBooking,
    weekend10_claimed: weekendClaimed,

    welcome20_reserved:
      !hasPaidBooking && hasPendingBooking,

    weekend10_reserved:
      !weekendClaimed && weekendReserved,
  };
}
