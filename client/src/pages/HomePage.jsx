
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getPublishedEvents } from '../services/eventService';

function HomePage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadEvents() {
      setLoading(true);
      setError('');

      try {
        const data = await getPublishedEvents();

        if (active) {
          setEvents(data.slice(0, 4));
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
    <>
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <p className="eyebrow">
            DISCOVER YOUR NEXT EXPERIENCE
          </p>

          <h1>
            Find Events.
            <br />
            Create Memories.
          </h1>

          <p className="hero-description">
            Explore concerts, festivals and unforgettable
            experiences around you.
          </p>

          <Link to="/events" className="primary-button">
            Explore Events
          </Link>
        </div>
      </section>

      {/* Featured Events */}
      <section className="featured-events">
        <div className="featured-events-header">
          <div>
            <p className="section-eyebrow">WHAT'S HAPPENING</p>
            <h2>Featured Events</h2>
          </div>

          <Link to="/events" className="secondary-button">
            View All Events
          </Link>
        </div>

        {loading && (
          <p role="status">Loading events...</p>
        )}

        {error && (
          <p role="alert">
            {error}
          </p>
        )}

        {!loading && !error && events.length === 0 && (
          <div className="empty-events">
            <p>No upcoming events available right now.</p>
            <p>Check back soon for new experiences.</p>
          </div>
        )}

        {!loading && !error && events.length > 0 && (
          <div className="event-grid">
            {events.map((event) => {
              const prices = (event.ticket_tiers || [])
                .map((tier) => Number(tier.price))
                .filter(
                  (price) =>
                    Number.isFinite(price) && price >= 0
                );

              const startingPrice = prices.length
                ? Math.min(...prices)
                : null;

              return (
                <article className="event-card" key={event.id}>
                  {event.banner_url ? (
                    <img
                      src={event.banner_url}
                      alt={event.title}
                      loading="lazy"
                    />
                  ) : (
                    <div className="event-image-placeholder">
                      <span>VibePass Event</span>
                    </div>
                  )}

                  <div className="event-card-content">
                    <p className="event-category">
                      {event.categories?.name || 'Event'}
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
        )}
      </section>
    </>
  );
}

export default HomePage;
