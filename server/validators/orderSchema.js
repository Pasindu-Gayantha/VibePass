import { z } from 'zod';

export const createOrderSchema = z.object({
  tier_id: z.string({ required_error: 'Tier ID is required' }).uuid('Invalid ticket tier ID'),
  quantity: z
    .number({ required_error: 'Quantity is required' })
    .int('Quantity must be an integer')
    .min(1, 'Quantity must be at least 1')
    .max(10, 'Quantity cannot exceed 10'),
  customer_name: z
    .string({ required_error: 'Customer name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name cannot exceed 100 characters'),
  customer_email: z
    .string({ required_error: 'Customer email is required' })
    .trim()
    .email('Invalid email address')
    .toLowerCase(),
  customer_phone: z
    .string({ required_error: 'Customer phone is required' })
    .trim()
    .regex(/^(?:07\d{8}|\+947\d{8}|\d{9,12})$/, 'Invalid phone number format'),
  payment_method: z.enum(['credit_debit_card', 'qr_payment'], {
    errorMap: () => ({ message: 'Payment method must be "credit_debit_card" or "qr_payment"' }),
  }),
  promo_code: z
    .string()
    .trim()
    .max(40)
    .optional()
    .nullable()
    .transform((val) => (val ? val.toUpperCase() : null)),
  idempotency_key: z.string().trim().max(100).optional().nullable(),
});
