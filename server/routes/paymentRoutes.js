import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { handleVerifyPayment } from '../controllers/paymentController.js';

const router = Router();

// POST /api/payments/verify - Idempotent demo payment verification & ticket issuance
router.post('/verify', authenticate, handleVerifyPayment);

export default router;
