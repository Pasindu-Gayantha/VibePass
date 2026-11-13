
import { supabase } from './supabaseClient';

// Get all published events with categories
// and ticket tier information.
export async function getPublishedEvents() {
  const { data, error } = await supabase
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

  return data ?? [];
}

// Get details for one published event.
export async function getEventById(eventId) {
  const { data, error } = await supabase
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
    .eq('id', eventId)
    .eq('status', 'published')
    .single();

  if (error) throw error;

  return data;
}
