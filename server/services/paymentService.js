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

  if (!adminClient) {
    const error = new Error('Database service unavailable. Privileged database client not configured.');
    error.statusCode = 503;
    throw error;
  }

  // Execute atomic transactional payment verification and ticket issuance via approved RPC
  const { data: rpcData, error: rpcError } = await adminClient.rpc(
    'complete_vibepass_demo_payment',
    {
      p_order_id: orderId || null,
      p_booking_reference: bookingReference || null,
      p_actor_user_id: callerUserId,
    }
  );

  if (rpcError) {
    if (rpcError.code === 'P0001') {
      const msg = rpcError.message || '';
      const error = new Error(msg || 'Payment verification conflict.');
      if (msg.toLowerCase().includes('not found')) {
        error.statusCode = 404;
      } else if (msg.toLowerCase().includes('denied') || msg.toLowerCase().includes('own')) {
        error.statusCode = 403;
      } else {
        error.statusCode = 400;
      }
      throw error;
    }

    if (rpcError.code === '42501') {
      const error = new Error('Access denied. You do not own this order.');
      error.statusCode = 403;
      throw error;
    }

    if (rpcError.code === '42883') {
      const error = new Error(
        'Atomic payment procedure (complete_vibepass_demo_payment) is required but not installed in database.'
      );
      error.statusCode = 503;
      throw error;
    }

    const error = new Error(rpcError.message || 'Payment verification failed.');
    error.statusCode = 500;
    throw error;
  }

  if (!rpcData) {
    const error = new Error('No response from payment verification procedure.');
    error.statusCode = 500;
    throw error;
  }

  return rpcData;
}
