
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
        <p role="status">Loading event details...</p>
      </main>
    );
  }

  if (error || !event) {
    return (
      <section className="event-details-page">
        <h1>Event Not Found</h1>

        <p role="alert">
          {error || 'Event not found.'}
        </p>

        <Link to="/events" className="secondary-button">
          Back to Events
        </Link>
      </section>
    );
  }

  // Sort tickets by price
  const ticketTiers = [...(event.ticket_tiers || [])].sort(
    (a, b) => Number(a.price) - Number(b.price)
  );

  // Check whether every ticket type is sold out
  const allSoldOut =
    ticketTiers.length > 0 &&
    ticketTiers.every(
      (tier) =>
        Number(tier.available_quantity) <= 0
    );

  // Event date
  const formattedDate = event.event_date
    ? new Date(event.event_date).toLocaleString(
        'en-LK',
        {
          timeZone: 'Asia/Colombo',
          dateStyle: 'long',
          timeStyle: 'short',
        }
      )
    : 'Date TBA';

  return (
    <section className="event-details-page">

      {/* Back to events */}
      <Link
        to="/events"
        className="event-back-link"
      >
        ← Back to Events
      </Link>

      <div className="event-details-layout">

        {/* Event information */}
        <div className="event-details-main">

          {event.banner_url && (
            <img
              src={event.banner_url}
              alt={event.title}
              className="event-details-banner"
            />
          )}

          <div className="event-details-content">

            <h1>{event.title}</h1>

            {allSoldOut && (
              <span className="event-sold-out-badge">
                SOLD OUT
              </span>
            )}

            <div className="event-details-meta">
              <p>
                <strong>Date:</strong>{' '}
                {formattedDate}
              </p>

              <p>
                <strong>Venue:</strong>{' '}
                {event.venue || 'TBA'}
              </p>

              {event.location && (
                <p>
                  <strong>Location:</strong>{' '}
                  {event.location}
                </p>
              )}

              {event.category?.name && (
                <p>
                  <strong>Category:</strong>{' '}
                  {event.category.name}
                </p>
              )}
            </div>

            {event.description && (
              <div className="event-description">
                <h2>About This Event</h2>
                <p>{event.description}</p>
              </div>
            )}

          </div>
        </div>

        {/* Ticket information */}
        <aside className="event-ticket-section">

          <h2>Available Tickets</h2>

          {ticketTiers.length === 0 ? (
            <p>
              Ticket information is not available yet.
            </p>
          ) : (
            <div className="event-ticket-list">

              {ticketTiers.map((tier) => {
                const available = Math.max(
                  0,
                  Number(tier.available_quantity) || 0
                );

                const price = Number(tier.price);
                const soldOut = available === 0;

                return (
                  <div
                    key={tier.id}
                    className={`event-ticket-card ${
                      soldOut ? 'sold-out' : ''
                    }`}
                  >

                    <div className="event-ticket-info">

                      <h3>
                        {tier.tier_name}
                      </h3>

                      <p className="event-ticket-price">
                        {Number.isFinite(price)
                          ? `LKR ${price.toLocaleString('en-LK')}`
                          : 'Price TBA'}
                      </p>

                      <p className="event-ticket-availability">
                        {soldOut
                          ? 'Sold Out'
                          : `${available} tickets available`}
                      </p>

                    </div>

                    {soldOut ? (
                      <button
                        type="button"
                        className="event-book-button"
                        disabled
                      >
                        Sold Out
                      </button>
                    ) : (
                      <Link
                        to={`/events/${event.id}/book`}
                        className="primary-button event-book-button"
                      >
                        Book Tickets
                      </Link>
                    )}

                  </div>
                );
              })}

            </div>
          )}

          {/* All tickets sold out message */}
          {allSoldOut ? (
            <p className="event-booking-note event-all-sold-out">
              All tickets for this event are sold out.
            </p>
          ) : (
            <p className="event-booking-note">
              Tickets are subject to availability.
            </p>
          )}

        </aside>
      </div>
    </section>
  );
}

export default EventDetailsPage;
