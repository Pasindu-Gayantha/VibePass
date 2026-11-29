import { adminClient } from '../config/supabase.js';

export const authorizeRole = (...roles) => async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Login required',
      });
    }

    if (!adminClient) {
      return res.status(503).json({
        success: false,
        message: 'Server not configured',
      });
    }

    const { data, error } = await adminClient
      .from('user_profiles')
      .select('id, role, full_name, email')
      .eq('id', req.user.id)
      .single();

    if (error || !data || !roles.includes(data.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden',
      });
    }

    req.profile = data;
    return next();
  } catch (err) {
    return next(err);
  }
};
