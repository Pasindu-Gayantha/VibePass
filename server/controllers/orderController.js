import { createOrderSchema } from '../validators/orderSchema.js';
import {
  createOrder,
  getOrderById,
  getUserOrders,
} from '../services/bookingService.js';

export async function handleCreateOrder(req, res, next) {
  try {
    const validatedData = createOrderSchema.parse(req.body);

    const orderResult = await createOrder({
      actorUserId: req.user.id,
      tierId: validatedData.tier_id,
      quantity: validatedData.quantity,
      customerName: validatedData.customer_name,
      customerEmail: validatedData.customer_email,
      customerPhone: validatedData.customer_phone,
      paymentMethod: validatedData.payment_method,
      promoCode: validatedData.promo_code,
      idempotencyKey: validatedData.idempotency_key,
    });

    return res.status(201).json({
      success: true,
      message: 'Order created successfully. Pending demo payment.',
      data: orderResult,
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleGetOrderById(req, res, next) {
  try {
    const { id } = req.params;
    const callerUserId = req.user.id;
    const callerRole = req.profile?.role || 'attendee';

    const order = await getOrderById(id, callerUserId, callerRole);

    return res.status(200).json({
      success: true,
      data: order,
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleGetMyOrders(req, res, next) {
  try {
    const callerUserId = req.user.id;
    const orders = await getUserOrders(callerUserId);

    return res.status(200).json({
      success: true,
      data: orders,
    });
  } catch (err) {
    return next(err);
  }
}
