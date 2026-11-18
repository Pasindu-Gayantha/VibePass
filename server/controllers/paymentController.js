import { verifyPaymentSchema } from '../validators/paymentSchema.js';
import { verifyDemoPayment } from '../services/paymentService.js';

export async function handleVerifyPayment(req, res, next) {
  try {
    const validatedData = verifyPaymentSchema.parse(req.body);

    const result = await verifyDemoPayment({
      callerUserId: req.user.id,
      bookingReference: validatedData.booking_reference,
      orderId: validatedData.order_id,
    });

    const message = result.already_verified
      ? 'Payment has already been verified previously.'
      : 'Demo payment verified successfully. Tickets issued.';

    return res.status(200).json({
      success: true,
      message,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}
