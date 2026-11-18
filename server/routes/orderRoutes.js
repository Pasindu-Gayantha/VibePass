import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorizeRole } from '../middleware/authorizeRole.js';
import {
  handleCreateOrder,
  handleGetOrderById,
  handleGetMyOrders,
} from '../controllers/orderController.js';

const router = Router();

// POST /api/orders - Create pending order & atomically reserve ticket stock
router.post('/', authenticate, authorizeRole('attendee'), handleCreateOrder);

// GET /api/orders/my - Caller's order history
router.get('/my', authenticate, authorizeRole('attendee'), handleGetMyOrders);

// GET /api/orders/:id - Get specific order by ID (owner or admin only)
router.get('/:id', authenticate, handleGetOrderById);

export default router;
