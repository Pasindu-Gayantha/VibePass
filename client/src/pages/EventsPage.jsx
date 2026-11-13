
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getPublishedEvents } from '../services/eventService';

function EventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadEvents() {
      try {
        const data = await getPublishedEvents();

        if (active) {
          setEvents(data);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load events.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadEvents();

    return () => {
      active = false;
    };
  }, []);

  if (loading) return <p>Loading events...</p>;

  if (error) return <p role="alert">Error: {error}</p>;

  return (
    <section>
      <h1>VibePass Events</h1>
      <p>Discover upcoming music experiences.</p>

      <p>Total Events: {events.length}</p>

      {events.length === 0 && <p>No events available.</p>}

      {events.map((event) => (
        <article key={event.id}>
          <h2>{event.title}</h2>

          {event.banner_url && (
            <img
              src={event.banner_url}
              alt={event.title}
              width="250"
              loading="lazy"
            />
          )}

          <p>Category: {event.categories?.name || 'N/A'}</p>
          <p>Venue: {event.venue}</p>
          <p>
            Date: {new Date(event.event_date).toLocaleString(
              'en-LK',
              { timeZone: 'Asia/Colombo' }
            )}
          </p>

          <p>Ticket Options: {event.ticket_tiers?.length ?? 0}</p>

          <Link to={`/events/${event.id}`}>
            View Details
          </Link>
        </article>
      ))}
    </section>
  );
}

export default EventsPage;
