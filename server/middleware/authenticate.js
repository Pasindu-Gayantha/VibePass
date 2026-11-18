import { authClient } from '../config/supabase.js';

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const match = /^Bearer\s+(.+)$/i.exec(authHeader);

    if (!match) {
      return res.status(401).json({
        success: false,
        message: 'Token required',
      });
    }

    if (!authClient) {
      return res.status(503).json({
        success: false,
        message: 'Authentication service unavailable',
      });
    }

    const token = match[1];
    const { data, error } = await authClient.auth.getUser(token);

    if (error || !data?.user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token',
      });
    }

    // Set authenticated user on request
    req.user = data.user;
    return next();
  } catch (err) {
    return next(err);
  }
}
