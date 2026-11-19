
import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorizeRole } from '../middleware/authorizeRole.js';
import {
  handleGetMyTickets,
  handleCheckInTicket,
} from '../controllers/ticketController.js';

const router = Router();

router.get(
  '/my',
  authenticate,
  authorizeRole('attendee'),
  handleGetMyTickets
);

router.post(
  '/check-in',
  authenticate,
  authorizeRole('admin'),
  handleCheckInTicket
);

export default router;
