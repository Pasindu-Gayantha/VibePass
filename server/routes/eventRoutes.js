import { Router } from 'express';
import { adminClient } from '../config/supabase.js';

const router = Router();

// GET /api/events - Public list of published events
router.get('/', async (_req, res, next) => {
  try {
    if (!adminClient) {
      return res.status(503).json({
        success: false,
        message: 'Database service unavailable',
      });
    }

    const { data, error } = await adminClient
      .from('events')
      .select(`
        id,
        title,
        description,
        venue,
        event_date,
        banner_url,
        status,
        is_featured,
        categories (
          id,
          name,
          slug
        ),
        ticket_tiers (
          id,
          tier_name,
          price,
          available_quantity
        )
      `)
      .eq('status', 'published')
      .order('event_date', { ascending: true });

    if (error) throw error;
    return res.status(200).json({ success: true, data: data || [] });
  } catch (err) {
    return next(err);
  }
});

// GET /api/events/:id - Public details of single published event
router.get('/:id', async (req, res, next) => {
  try {
    if (!adminClient) {
      return res.status(503).json({
        success: false,
        message: 'Database service unavailable',
      });
    }

    const { data, error } = await adminClient
      .from('events')
      .select(`
        id,
        title,
        description,
        venue,
        event_date,
        banner_url,
        categories (
          name,
          slug
        ),
        ticket_tiers (
          id,
          tier_name,
          price,
          available_quantity
        )
      `)
      .eq('id', req.params.id)
      .eq('status', 'published')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return res.status(404).json({ success: false, message: 'Event not found or not published' });
    }

    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
});

export default router;
