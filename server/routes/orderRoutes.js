import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorizeRole } from '../middleware/authorizeRole.js';
import {
  handleCreateOrder,
  handleGetOrderById,
  handleGetMyOrders,
  handleCancelPendingOrder,
} from '../controllers/orderController.js';

const router = Router();

// POST /api/orders - Create pending order & atomically reserve ticket stock
router.post('/', authenticate, authorizeRole('attendee'), handleCreateOrder);

// GET /api/orders/my - Caller's order history
router.get('/my', authenticate, authorizeRole('attendee'), handleGetMyOrders);

// POST /api/orders/:id/cancel - Owner cancels pending reservation (no stock double-release)
router.post('/:id/cancel', authenticate, authorizeRole('attendee'), handleCancelPendingOrder);

// GET /api/orders/:id - Get specific order by ID (owner or admin only)
router.get('/:id', authenticate, handleGetOrderById);

export default router;
