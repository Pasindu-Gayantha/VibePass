import { z } from 'zod';

export const verifyPaymentSchema = z
  .object({
    booking_reference: z
      .string()
      .trim()
      .min(5, 'Booking reference must be at least 5 characters')
      .max(50, 'Booking reference too long')
      .optional(),
    order_id: z.string().uuid('Invalid order ID format').optional(),
  })
  .refine(
    (data) => data.booking_reference || data.order_id,
    'Either booking_reference or order_id is required.'
  );
