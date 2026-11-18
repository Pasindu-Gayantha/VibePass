import { Router } from 'express';

const router = Router();

// GET /api/health - Public health check endpoint
router.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'VibePass API running',
    timestamp: new Date().toISOString(),
  });
});

export default router;
