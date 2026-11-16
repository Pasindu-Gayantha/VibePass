
import { useEffect, useState } from 'react';
import {
  Link,
  useLocation,
  useParams,
} from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { getEventById } from '../services/eventService';
import './CheckoutPage.css';

function CheckoutPage() {
  const { eventId } = useParams();
  const location = useLocation();
  const { user, profile } = useAuth();

  const tierId = location.state?.tierId;
  const quantity = Number(location.state?.quantity);

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('credit_debit_card');

  useEffect(() => {
    let active = true;

    async function loadEvent() {
      if (!tierId || !Number.isInteger(quantity) ||
          quantity < 1 || quantity > 10) {
        setError('Invalid booking selection.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');

      try {
        const data = await getEventById(eventId);

        if (active) {
          setEvent(data);
        }
      } catch (err) {
        if (active) {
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
  }, [eventId, tierId, quantity]);

  if (loading) {
    return (
      <section className="checkout-page">
        <p role="status">Loading checkout details...</p>
      </section>
    );
  }

  if (error || !event) {
    return (
      <section className="checkout-page">
        <h1>Checkout Unavailable</h1>
        <p role="alert">
          {error || 'Event not found.'}
        </p>
        <Link to={`/events/${eventId}/book`}>
          Back to Booking
        </Link>
      </section>
    );
  }

  const tier = (event.ticket_tiers || []).find(
    (item) => String(item.id) === String(tierId)
  );

  const price = tier ? Number(tier.price) : NaN;
  const available = tier
    ? Number(tier.available_quantity)
    : 0;

  const validSelection =
    Boolean(tier) &&
    Number.isFinite(price) &&
    price >= 0 &&
    Number.isFinite(available) &&
    available >= quantity &&
    Number.isInteger(quantity) &&
    quantity >= 1 &&
    quantity <= 10;

  if (!validSelection) {
    return (
      <section className="checkout-page">
        <h1>Booking Selection Unavailable</h1>
        <p>
          Your selected ticket type or quantity is no
          longer available. Please select again.
        </p>
        <Link to={`/events/${eventId}/book`}>
          Back to Booking
        </Link>
      </section>
    );
  }

  const total = price * quantity;

  return (
    <section className="checkout-page">
      <div className="checkout-heading">
        <p className="checkout-label">VIBEPASS CHECKOUT</p>
        <h1>Review Your Booking</h1>
        <p>
          Check your ticket details before continuing.
        </p>
      </div>

      <div className="checkout-layout">
        <div className="checkout-card">
          <h2>Your Information</h2>

          <div className="checkout-detail">
            <span>Full Name</span>
            <strong>
              {profile?.full_name || 'Not provided'}
            </strong>
          </div>

          <div className="checkout-detail">
            <span>Email Address</span>
            <strong>{user?.email || 'Not available'}</strong>
          </div>

          <div className="checkout-detail">
            <span>Phone Number</span>
            <strong>{profile?.phone || 'Not provided'}</strong>
          </div>

          <p className="checkout-help">
            Your account email is used for booking
            identification and cannot be changed here.
          </p>

          <h2 className="checkout-payment-heading">
            Demo Payment Method
          </h2>

          <div className="checkout-payment-options">
            <label className="checkout-payment-option">
              <input
                type="radio"
                name="paymentMethod"
                value="credit_debit_card"
                checked={paymentMethod === 'credit_debit_card'}
                onChange={() =>
                  setPaymentMethod('credit_debit_card')
                }
              />
              Credit / Debit Card (Demo)
            </label>

            <label className="checkout-payment-option">
              <input
                type="radio"
                name="paymentMethod"
                value="qr_payment"
                checked={paymentMethod === 'qr_payment'}
                onChange={() =>
                  setPaymentMethod('qr_payment')
                }
              />
              QR Payment (Demo)
            </label>
          </div>

          <p className="checkout-help">
            This is a demonstration only. No real
            payment will be charged.
          </p>
        </div>

        <div className="checkout-card checkout-summary">
          <h2>Order Summary</h2>

          <div className="checkout-detail">
            <span>Event</span>
            <strong>{event.title}</strong>
          </div>

          <div className="checkout-detail">
            <span>Ticket Type</span>
            <strong>{tier.tier_name}</strong>
          </div>

          <div className="checkout-detail">
            <span>Quantity</span>
            <strong>{quantity}</strong>
          </div>

          <div className="checkout-detail">
            <span>Ticket Price</span>
            <strong>
              LKR {price.toLocaleString('en-LK')}
            </strong>
          </div>

          <div className="checkout-total">
            <span>Estimated Total</span>
            <strong>
              LKR {total.toLocaleString('en-LK')}
            </strong>
          </div>

          <p className="checkout-help">
            Final price and availability will be
            verified by the backend.
          </p>

          <button
            type="button"
            className="primary-button checkout-submit"
            disabled
          >
            Confirm Booking (Coming Soon)
          </button>

          <Link
            to={`/events/${eventId}/book`}
            className="checkout-back"
          >
            Back to Booking
          </Link>
        </div>
      </div>
    </section>
  );
}

export default CheckoutPage;
