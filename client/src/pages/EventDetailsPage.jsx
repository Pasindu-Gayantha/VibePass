
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getEventById } from '../services/eventService';
import './EventDetailsPage.css';

function EventDetailsPage() {
  const { eventId } = useParams();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadEvent() {
      setLoading(true);
      setError('');
      setEvent(null);

      try {
        const data = await getEventById(eventId);

        if (active) {
          setEvent(data);
        }
      } catch (err) {
        console.error('Failed to load event:', err);

        if (active) {
          setError(
            "We couldn't find the event you're looking for. Please check the event link or explore other events."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadEvent();

    return () => {
      active = false;
    };
  }, [eventId]);

  if (loading) {
    return (
      <main className="event-details-page">
        <p>Loading event details...</p>
      </main>
    );
  }

  if (error || !event) {
    return (
      <section className="event-details-page">
        <h1>Event Not Found</h1>

        <p role="alert">
          {error ||
            "We couldn't find the event you're looking for. Please check the event link or explore other events."}
        </p>

        <Link to="/events" className="secondary-button">
          Back to Events
        </Link>
      </section>
    );
  }

  const ticketTiers = [...(event.ticket_tiers || [])].sort(
    (a, b) => Number(a.price) - Number(b.price)
  );

  const formattedDate = event.event_date
    ? new Date(event.event_date).toLocaleString('en-LK', {
        timeZone: 'Asia/Colombo',
        dateStyle: 'long',
        timeStyle: 'short',
      })
    : 'Date TBA';

  return (
    <section className="event-details-page">
      <Link to="/events" className="event-back-link">
        ← Back to All Events
      </Link>

      <div className="event-details-heading">
        <span
          className={`event-details-category category-${event.categories?.slug || 'other'}`}
        >
          {event.categories?.name || 'Live Event'}
        </span>

        <h1>{event.title}</h1>

        <p>
          Discover everything you need to know about this event.
        </p>
      </div>

      <div className="event-details-layout">
        <div className="event-details-main">
          {event.banner_url && (
            <img
              src={event.banner_url}
              alt={event.title}
              className="event-details-banner"
            />
          )}

          <div className="event-info-panel">
            <h2>Event Information</h2>

            <div className="event-info-item">
              <strong>Location</strong>
              <span>{event.venue || 'Venue TBA'}</span>
            </div>

            <div className="event-info-item">
              <strong>Date & Time</strong>
              <span>{formattedDate}</span>
            </div>

            <div className="event-info-item">
              <strong>Category</strong>
              <span>
                {event.categories?.name || 'Not available'}
              </span>
            </div>
          </div>

          <div className="event-description-panel">
            <h2>About This Event</h2>

            <p>
              {event.description || 'No description available.'}
            </p>
          </div>
        </div>

        <aside className="event-tickets-panel">
          <h2>Choose Your Tickets</h2>

          <p>Select your preferred ticket type.</p>

          {ticketTiers.length === 0 ? (
            <p>No ticket types are available.</p>
          ) : (
            <div className="event-ticket-list">
              {ticketTiers.map((tier) => {
                const available = Number(
                  tier.available_quantity
                );

                return (
                  <div
                    className="event-ticket-card"
                    key={tier.id}
                  >
                    <div className="event-ticket-header">
                      <h3>{tier.tier_name}</h3>

                      <span
                        className={
                          available > 0
                            ? 'ticket-available'
                            : 'ticket-sold-out'
                        }
                      >
                        {available > 0
                          ? 'Available'
                          : 'Sold Out'}
                      </span>
                    </div>

                    <p className="event-ticket-price">
                      LKR{' '}
                      {Number(tier.price).toLocaleString(
                        'en-LK'
                      )}
                    </p>

                    <p className="event-ticket-quantity">
                      {available} tickets remaining
                    </p>

                    {available > 0 ? (
                      <Link
                        to={`/events/${event.id}/book`}
                        className="primary-button event-book-button"
                      >
                        Book Tickets
                      </Link>
                    ) : (
                      <button
                        type="button"
                        className="event-book-button"
                        disabled
                      >
                        Sold Out
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <p className="event-booking-note">
            Tickets are subject to availability.
          </p>
        </aside>
      </div>
    </section>
  );
}

export default EventDetailsPage;
