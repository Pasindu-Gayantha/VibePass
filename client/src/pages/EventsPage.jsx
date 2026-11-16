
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

  return (
    <section className="featured-events">
      <h1>All Events</h1>

      <p>
        Discover and book tickets for upcoming concerts,
        festivals and experiences.
      </p>

      {loading && <p>Loading events...</p>}

      {error && <p role="alert">{error}</p>}

      {!loading && !error && (
        <>
          <p>Total Events: {events.length}</p>

          {events.length === 0 && (
            <p>No events available right now.</p>
          )}

          <div className="event-grid">
            {events.map((event) => {
              const prices = (event.ticket_tiers || [])
                .map((tier) => Number(tier.price))
                .filter(Number.isFinite);

              const startingPrice = prices.length
                ? Math.min(...prices)
                : null;

              return (
                <article className="event-card" key={event.id}>
                  {event.banner_url && (
                    <img
                      src={event.banner_url}
                      alt={event.title}
                      loading="lazy"
                    />
                  )}

                  <div className="event-card-content">
                    <p className="event-category">
                      {event.categories?.name || 'Music'}
                    </p>

                    <h3>{event.title}</h3>

                    <p className="event-date-and-venue">
                      {event.venue || 'Venue TBA'}
                    </p>

                    <p className="event-price">
                      {startingPrice !== null
                        ? `From LKR ${startingPrice.toLocaleString('en-LK')}`
                        : 'Price TBA'}
                    </p>

                    <Link
                      to={`/events/${event.id}`}
                      className="secondary-button"
                    >
                      View Details
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

export default EventsPage;
