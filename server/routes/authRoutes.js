import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { adminClient } from '../config/supabase.js';

const router = Router();

// GET /api/me - Returns authenticated user details and profile
router.get('/me', authenticate, async (req, res, next) => {
  try {
    let profile = null;
    if (adminClient) {
      const { data } = await adminClient
        .from('user_profiles')
        .select('id, full_name, email, phone, role')
        .eq('id', req.user.id)
        .single();
      profile = data;
    }

    return res.status(200).json({
      success: true,
      data: {
        user: {
          id: req.user.id,
          email: req.user.email,
        },
        profile,
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
