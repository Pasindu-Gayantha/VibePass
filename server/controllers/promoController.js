import { validatePromoSchema } from '../validators/promoSchema.js';
import {
  validatePromoCode,
  getAttendeePromoStatus,
} from '../services/promoService.js';

export async function validatePromo(req, res, next) {
  try {
    const validatedData = validatePromoSchema.parse(req.body);

    const result = await validatePromoCode({
      userId: req.user.id,
      code: validatedData.code,
      tierId: validatedData.tier_id,
      quantity: validatedData.quantity,
    });

    return res.status(200).json({
      success: true,
      message: 'Promo code is valid',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getPromoStatus(req, res, next) {
  try {
    const status = await getAttendeePromoStatus(req.user.id);

    return res.status(200).json({
      success: true,
      data: status,
    });
  } catch (err) {
    return next(err);
  }
}
