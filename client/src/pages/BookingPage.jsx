
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getEventById } from '../services/eventService';
import './BookingPage.css';

function BookingPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTier, setSelectedTier] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    let active = true;

    async function loadEvent() {
      setLoading(true);
      setError('');
      setSelectedTier('');
      setQuantity(1);

      try {
        const data = await getEventById(eventId);

        if (active) {
          setEvent(data);
        }
      } catch (err) {
        if (active) {
          setEvent(null);
          setError(err.message || 'Failed to load event.');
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
      <section className="booking-page">
        <p role="status">Loading ticket information...</p>
      </section>
    );
  }

  if (error || !event) {
    return (
      <section className="booking-page">
        <h1>Booking Unavailable</h1>
        <p role="alert">
          {error || 'Event not found.'}
        </p>
        <Link to="/events">Back to Events</Link>
      </section>
    );
  }

  const tiers = [...(event.ticket_tiers || [])]
    .sort((a, b) => Number(a.price) - Number(b.price));
  
  
  const allSoldOut =
    tiers.length > 0 &&
    tiers.every(
     (item) => Number(item.available_quantity) <= 0
  );

  const tier = tiers.find(
    (item) => String(item.id) === selectedTier
  );

  const available = Math.max(
    0,
    Number(tier?.available_quantity) || 0
  );

  const maxQuantity = Math.min(available, 10);
  const price = tier ? Number(tier.price) : 0;
  const total = price * quantity;

  const canContinue =
    Boolean(tier) &&
    available > 0 &&
    Number.isFinite(price) &&
    price >= 0 &&
    Number.isInteger(quantity) &&
    quantity >= 1 &&
    quantity <= maxQuantity;

  function handleContinue() {
    if (!canContinue) return;

    navigate(`/events/${eventId}/checkout`, {
      state: {
        tierId: tier.id,
        quantity,
      },
    });
  }

  return (
    <section className="booking-page">
      <div className="booking-heading">
        <p className="booking-label">VIBEPASS BOOKING</p>
        <h1>Book Your Tickets</h1>
        <p>Choose your ticket type and number of tickets.</p>
      </div>

      <div className="booking-layout">
        <div className="booking-card">
          <h2>{event.title}</h2>

          {event.banner_url && (
            <img
              src={event.banner_url}
              alt={event.title}
              className="booking-event-image"
            />
          )}

          <p>
            <strong>Venue:</strong> {event.venue || 'TBA'}
          </p>

          <p>
            <strong>Date:</strong>{' '}
            {event.event_date
              ? new Date(event.event_date).toLocaleString(
                  'en-LK',
                  {
                    timeZone: 'Asia/Colombo',
                    dateStyle: 'long',
                    timeStyle: 'short',
                  }
                )
              : 'TBA'}
          </p>

          <h3>Select Ticket Type</h3>

          {allSoldOut && (
            <div className="booking-sold-out-message" role="status">
              <strong>Tickets Sold Out</strong>
              <p>
                 All ticket types for this event are currently
                 sold out. Please explore other events.
              </p>
            </div>
          )}
          
          {tiers.length === 0 ? (
            <p>No ticket types available.</p>
          ) : (
            <div className="booking-tiers">
              {tiers.map((item) => {
                const stock = Math.max(
                  0,
                  Number(item.available_quantity) || 0
                );

                const itemPrice = Number(item.price);
                const soldOut = stock === 0;

                return (
                  <label
                    key={item.id}
                    className={`booking-tier ${
                      selectedTier === String(item.id)
                        ? 'selected'
                        : ''
                    } ${soldOut ? 'sold-out' : ''}`}
                  >
                    <input
                      type="radio"
                      name="ticketTier"
                      value={item.id}
                      checked={
                        selectedTier === String(item.id)
                      }
                      disabled={soldOut}
                      onChange={() => {
                        setSelectedTier(String(item.id));
                        setQuantity(1);
                      }}
                    />

                    <span>
                      <strong>{item.tier_name}</strong>
                      {soldOut && <small>Sold Out</small>}
                    </span>

                    <strong>
                      {Number.isFinite(itemPrice)
                        ? `LKR ${itemPrice.toLocaleString('en-LK')}`
                        : 'Price TBA'}
                    </strong>
                  </label>
                );
              })}
            </div>
          )}

          {tier && (
            <div className="booking-quantity">
              <label htmlFor="ticket-quantity">
                Number of Tickets
              </label>

              <select
                id="ticket-quantity"
                value={quantity}
                onChange={(e) =>
                  setQuantity(Number(e.target.value))
                }
              >
                {Array.from(
                  { length: maxQuantity },
                  (_, i) => i + 1
                ).map((number) => (
                  <option key={number} value={number}>
                    {number}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="booking-card booking-summary">
          <h2>Booking Summary</h2>

          <div className="booking-summary-row">
            <span>Event</span>
            <strong>{event.title}</strong>
          </div>

          <div className="booking-summary-row">
            <span>Ticket Type</span>
            <strong>
              {tier?.tier_name || 'Not selected'}
            </strong>
          </div>

          <div className="booking-summary-row">
            <span>Quantity</span>
            <strong>{tier ? quantity : '-'}</strong>
          </div>

          <div className="booking-summary-row">
            <span>Price per Ticket</span>
            <strong>
              {tier
                ? `LKR ${price.toLocaleString('en-LK')}`
                : '-'}
            </strong>
          </div>

          <div className="booking-summary-total">
            <span>Estimated Total</span>
            <strong>
              LKR {tier ? total.toLocaleString('en-LK') : '0'}
            </strong>
          </div>

          <p className="booking-note">
            Final price and ticket availability will
            be verified at checkout.
          </p>

          <button
            type="button"
            className="primary-button booking-continue"
            disabled={!canContinue}
            onClick={handleContinue}
          >
            Continue to Checkout
          </button>

          <Link
            to={`/events/${eventId}`}
            className="booking-back"
          >
            Back to Event Details
          </Link>
        </div>
      </div>
    </section>
  );
}

export default BookingPage;
