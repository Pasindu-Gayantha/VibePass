
import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorizeRole } from '../middleware/authorizeRole.js';

import {
  handleGetMyTickets,
  handleCheckInTicket,
} from '../controllers/ticketController.js';

import {
  handleGetAdminSalesStats,
} from '../controllers/adminStatsController.js';

const router = Router();

// Attendee - Get personal tickets
router.get(
  '/my',
  authenticate,
  authorizeRole('attendee'),
  handleGetMyTickets
);

// Admin - Get platform sales statistics
router.get(
  '/admin/stats',
  authenticate,
  authorizeRole('admin'),
  handleGetAdminSalesStats
);

// Admin - Manual ticket check-in
router.post(
  '/check-in',
  authenticate,
  authorizeRole('admin'),
  handleCheckInTicket
);

export default router;
