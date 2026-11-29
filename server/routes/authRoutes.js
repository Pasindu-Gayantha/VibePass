import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { adminClient } from '../config/supabase.js';

const router = Router();

// GET /api/me - Returns authenticated user details and profile
router.get('/me', authenticate, async (req, res, next) => {
  try {
    if (!adminClient) {
      return res.status(503).json({
        success: false,
        message: 'Database service unavailable',
      });
    }

    const { data, error } = await adminClient
      .from('user_profiles')
      .select('id, full_name, email, phone, role')
      .eq('id', req.user.id)
      .single();

    if (error || !data) {
      return res.status(404).json({
        success: false,
        message: 'User profile not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        user: {
          id: req.user.id,
          email: req.user.email,
        },
        profile: data,
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
