
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import { apiRequest } from '../services/apiClient';
import './PaymentStatusPage.css';

async function secureRequest(path, options = {}) {
  const { data, error } = await supabase.auth.getSession();

  if (error || !data.session?.access_token) {
    throw new Error('Please log in again to continue.');
  }

  return apiRequest(path, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${data.session.access_token}`,
    },
  });
}

function PaymentStatusPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const actionLock = useRef(false);

  const loadOrder = useCallback(async () => {
    try {
      const response = await secureRequest(`/orders/${orderId}`);
      setOrder(response.data);
      setError('');
      return response.data;
    } catch (err) {
      setError(err.message || 'Unable to load booking.');
      return null;
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const paid = order?.payment_status === 'demo_paid';
  const cancelled = order?.payment_status === 'cancelled';
  const pending = order?.payment_status === 'pending';

  async function confirmBooking() {
    if (actionLock.current || !pending) return;

    actionLock.current = true;
    setProcessing(true);
    setError('');

    try {
      await secureRequest('/payments/verify', {
        method: 'POST',
        body: JSON.stringify({ order_id: orderId }),
      });

      const updated = await loadOrder();

      if (updated?.payment_status !== 'demo_paid') {
        throw new Error('Payment result could not be confirmed.');
      }
    } catch (err) {
      setError(err.message || 'Demo payment failed. Please retry.');
      await loadOrder();
      setError(err.message || 'Demo payment failed. Please retry.');
    } finally {
      setProcessing(false);
      actionLock.current = false;
    }
  }

  async function cancelBooking() {
    if (actionLock.current || !pending) return;

    actionLock.current = true;
    setProcessing(true);
    setError('');

    try {
      await secureRequest(`/orders/${orderId}/cancel`, {
        method: 'POST',
      });

      const updated = await loadOrder();

      if (updated?.payment_status !== 'cancelled') {
        throw new Error('Cancellation could not be confirmed.');
      }

      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not cancel booking.');
      await loadOrder();
      setError(err.message || 'Could not cancel booking.');
    } finally {
      setProcessing(false);
      actionLock.current = false;
    }
  }

  if (loading) {
    return (
      <section className="payment-status-page">
        <div className="payment-status-card">
          <p role="status">Loading your booking...</p>
        </div>
      </section>
    );
  }

  const title = paid
    ? 'Booking Successful!'
    : cancelled
      ? 'Booking Cancelled'
      : pending
        ? 'Review Your Booking'
        : 'Booking Status Unavailable';

  const description = paid
    ? 'Your demo payment was successful and your tickets have been issued.'
    : cancelled
      ? 'Your booking has been cancelled.'
      : pending
        ? 'Please confirm or cancel your booking.'
        : 'Unable to determine the current booking status.';

  return (
    <section className="payment-status-page">
      <div className="payment-status-header">
        <p className="payment-status-label">VIBEPASS PAYMENT</p>
        <h1>Payment Status</h1>
        <p>View your booking and demo payment result.</p>
      </div>

      <div className="payment-status-card">
        <div
          className="payment-status-symbol"
          aria-hidden="true"
          style={paid ? {
            color: '#8bedb7',
            borderColor: '#4cda8c',
          } : {}}
        >
          {paid ? '✓' : cancelled ? '✕' : '?'}
        </div>

        <span className="payment-status-badge">
          {paid
            ? 'Paid'
            : cancelled
              ? 'Cancelled'
              : 'Awaiting Confirmation'}
        </span>

        <h2>{title}</h2>

        <p className="payment-status-description">
          {description}
        </p>

        {order && (
          <div className="payment-order-information">
            <div className="payment-order-details">
              <span>Booking Reference</span>
              <strong>{order.booking_reference}</strong>
            </div>

            <div className="payment-order-details">
              <span>Event</span>
              <strong>
                {order.ticket_tiers?.events?.title || 'Event'}
              </strong>
            </div>

            <div className="payment-order-details">
              <span>Tickets</span>
              <strong>{order.quantity}</strong>
            </div>

            <div className="payment-order-details">
              <span>Total Amount</span>
              <strong>
                LKR {Number(order.total_amount || 0)
                  .toLocaleString('en-LK')}
              </strong>
            </div>

            <div className="payment-current-state">
              <span>Current Status</span>
              <strong>
                {paid
                  ? 'Paid'
                  : cancelled
                    ? 'Cancelled'
                    : 'Awaiting Confirmation'}
              </strong>
            </div>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="payment-status-note"
            style={{ color: '#ff9eaf' }}
          >
            {error}
          </p>
        )}

        <p className="payment-status-note">
          No real money will be charged.
        </p>

        <div className="payment-status-actions">
          {paid && (
            <>
              <Link
                to="/my-tickets"
                className="payment-history-button"
              >
                View My Tickets →
              </Link>
              <Link
                to="/booking-history"
                className="payment-events-button"
              >
                Booking History →
              </Link>
            </>
          )}

          <Link
            to="/events"
            className="payment-events-button"
          >
            Explore Events
          </Link>
        </div>
      </div>

      {pending && (
        <div
          role="presentation"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(5, 4, 12, 0.82)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-dialog-title"
            style={{
              width: '100%',
              maxWidth: 440,
              padding: 28,
              borderRadius: 18,
              background: '#292038',
              border: '1px solid #684778',
              color: '#fff',
              textAlign: 'center',
              boxShadow: '0 20px 70px rgba(0,0,0,0.5)',
            }}
          >
            <div style={{ fontSize: 40, marginBottom: 12 }}>
              🎟️
            </div>

            <h2 id="booking-dialog-title">
              Confirm Your Booking?
            </h2>

            <p style={{ color: '#d5c4df', lineHeight: 1.7 }}>
              {order?.ticket_tiers?.events?.title || 'Your event'}
            </p>

            <p style={{ color: '#d5c4df' }}>
              {order.quantity} ticket(s) · LKR{' '}
              {Number(order.total_amount || 0)
                .toLocaleString('en-LK')}
            </p>

            <p style={{
              color: '#d5c4df',
              fontSize: 13,
              marginBottom: 20,
            }}>
              Confirm to complete your demo payment.
              No real money will be charged.
            </p>

            {error && (
              <p
                role="alert"
                style={{ color: '#ff9eaf', marginBottom: 16 }}
              >
                {error}
              </p>
            )}

            <div style={{
              display: 'flex',
              gap: 12,
              justifyContent: 'center',
            }}>
              <button
                type="button"
                onClick={cancelBooking}
                disabled={processing}
                style={{
                  padding: '12px 24px',
                  borderRadius: 9,
                  border: '1px solid #8d6a9e',
                  background: 'transparent',
                  color: 'white',
                  cursor: processing ? 'wait' : 'pointer',
                  fontWeight: 700,
                  flex: 1,
                }}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={confirmBooking}
                disabled={processing}
                autoFocus
                style={{
                  padding: '12px 24px',
                  borderRadius: 9,
                  border: 'none',
                  background: 'linear-gradient(90deg,#e83691,#933cc4)',
                  color: 'white',
                  cursor: processing ? 'wait' : 'pointer',
                  fontWeight: 700,
                  flex: 1,
                }}
              >
                {processing ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default PaymentStatusPage;
