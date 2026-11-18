import { z } from 'zod';

export const validatePromoSchema = z.object({
  code: z
    .string({ required_error: 'Promo code is required' })
    .trim()
    .min(1, 'Promo code cannot be empty')
    .max(40, 'Promo code cannot exceed 40 characters')
    .transform((val) => val.toUpperCase()),
  tier_id: z.string().uuid('Invalid ticket tier ID'),
  quantity: z
    .number({ required_error: 'Quantity is required' })
    .int('Quantity must be an integer')
    .min(1, 'Quantity must be at least 1')
    .max(10, 'Quantity cannot exceed 10'),
});
