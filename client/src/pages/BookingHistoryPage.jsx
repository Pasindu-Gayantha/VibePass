
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import { apiRequest } from '../services/apiClient';
import './BookingHistoryPage.css';

function BookingHistoryPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const { data, error: authError } =
        await supabase.auth.getSession();

      const token = data.session?.access_token;

      if (authError || !token) {
        throw new Error('Please log in to view bookings.');
      }

      const response = await apiRequest('/orders/my', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const allOrders = Array.isArray(response.data)
        ? response.data
        : [];

      // Show only Paid and Cancelled bookings.
      setOrders(
        allOrders.filter(
          (order) =>
            order.payment_status === 'demo_paid' ||
            order.payment_status === 'cancelled'
        )
      );
    } catch (err) {
      setError(err.message || 'Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  function statusLabel(status) {
    if (status === 'demo_paid') return 'Paid';
    if (status === 'cancelled') return 'Cancelled';
    return 'Unknown';
  }

  function statusStyle(status) {
    if (status === 'demo_paid') {
      return {
        color: '#8bedb7',
        background: 'rgba(38,178,105,0.14)',
        border: '1px solid rgba(76,218,140,0.38)',
      };
    }

    if (status === 'cancelled') {
      return {
        color: '#ff9eaf',
        background: 'rgba(233,69,96,0.14)',
        border: '1px solid rgba(255,108,132,0.35)',
      };
    }

    return {};
  }

  return (
    <section className="booking-history-page">
      <div className="history-header">
        <h1>Booking History</h1>
        <p>
          View your event bookings, payment details
          and issued tickets in one place.
        </p>
      </div>

      <div className="history-info">
        <h2>Your Bookings</h2>
        <p>
          Your completed and cancelled booking records
          are shown below.
        </p>
      </div>

      <div className="history-status-info">
        <h2>Payment Status</h2>
        <p>
          Your booking records are displayed as
          Paid or Cancelled.
        </p>

        <div className="history-status-list">
          <span className="history-paid">
            Paid
          </span>

          <span className="history-failed">
            Cancelled
          </span>
        </div>
      </div>

      {loading && (
        <div className="history-empty">
          <p role="status">
            Loading your bookings...
          </p>
        </div>
      )}

      {!loading && error && (
        <div className="history-empty">
          <h2>Could Not Load Bookings</h2>

          <p role="alert">
            {error}
          </p>

          <button
            type="button"
            className="history-explore-button"
            onClick={loadBookings}
            style={{ cursor: 'pointer' }}
          >
            Try Again
          </button>
        </div>
      )}

      {!loading && !error && orders.length === 0 && (
        <div className="history-empty">
          <div
            className="history-icon"
            aria-hidden="true"
          >
            🎟️
          </div>

          <h2>
            No Booking Records Available Yet
          </h2>

          <p>
            Your paid and cancelled bookings
            will appear here.
          </p>

          <Link
            to="/events"
            className="history-explore-button"
          >
            Explore Events →
          </Link>
        </div>
      )}

      {!loading && !error && orders.map((order) => {
        const tier = order.ticket_tiers;
        const event = tier?.events;
        const status = order.payment_status;

        return (
          <div
            className="history-info"
            key={order.id}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12,
                marginBottom: 16,
              }}
            >
              <h2 style={{ margin: 0 }}>
                {event?.title || 'Event Booking'}
              </h2>

              <span
                style={{
                  ...statusStyle(status),
                  padding: '8px 16px',
                  borderRadius: 20,
                  fontSize: 12,
                  fontWeight: 800,
                }}
              >
                {statusLabel(status)}
              </span>
            </div>

            <p>
              <strong>Booking Reference:</strong>{' '}
              {order.booking_reference}
            </p>

            <p>
              <strong>Ticket Type:</strong>{' '}
              {tier?.tier_name || 'General'}
            </p>

            <p>
              <strong>Quantity:</strong>{' '}
              {order.quantity}
            </p>

            <p>
              <strong>Total:</strong>{' '}
              LKR{' '}
              {Number(order.total_amount || 0)
                .toLocaleString('en-LK')}
            </p>

            <p>
              <strong>Booked On:</strong>{' '}
              {order.created_at
                ? new Date(order.created_at)
                    .toLocaleString('en-LK')
                : 'Not available'}
            </p>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
                marginTop: 18,
              }}
            >
              <Link
                to={`/payment-status/${order.id}`}
                className="history-explore-button"
                style={{ marginTop: 0 }}
              >
                View Booking Status
              </Link>

              {status === 'demo_paid' && (
                <Link
                  to="/my-tickets"
                  className="history-back-button"
                >
                  View Tickets
                </Link>
              )}
            </div>
          </div>
        );
      })}

      <div className="history-actions">
        <Link
          to="/my-tickets"
          className="history-back-button"
        >
          ← Back to My Tickets
        </Link>
      </div>
    </section>
  );
}

export default BookingHistoryPage;
