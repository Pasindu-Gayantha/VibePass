import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorizeRole } from '../middleware/authorizeRole.js';
import { handleGetMyTickets, handleCheckInTicket } from '../controllers/ticketController.js';

const router = Router();

// GET /api/tickets/my - Retrieve issued tickets for authenticated attendee
router.get('/my', authenticate, authorizeRole('attendee'), handleGetMyTickets);

// POST /api/tickets/check-in - Validate and check in ticket (Admin / Organizer only)
router.post('/check-in', authenticate, authorizeRole('admin', 'organizer'), handleCheckInTicket);

export default router;
