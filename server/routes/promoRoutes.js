import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorizeRole } from '../middleware/authorizeRole.js';
import { validatePromo, getPromoStatus } from '../controllers/promoController.js';

const router = Router();

// POST /api/promos/validate - Validates promo code and computes canonical discount
router.post('/validate', authenticate, authorizeRole('attendee'), validatePromo);

// GET /api/promos/my-status - Summary of attendee promo eligibility
router.get('/my-status', authenticate, authorizeRole('attendee'), getPromoStatus);

export default router;
