
import { Link, useParams } from 'react-router-dom';
import './PaymentStatusPage.css';

function PaymentStatusPage() {
  const { orderId } = useParams();

  return (
    <section className="payment-status-page">
      <div className="payment-status-header">
        <p className="payment-status-label">
          VIBEPASS PAYMENT
        </p>

        <h1>Payment Status</h1>

        <p>
          Check the status of your event ticket booking.
        </p>
      </div>

      <div className="payment-status-card">
        <div className="payment-status-symbol" aria-hidden="true">
          ?
        </div>

        <h2>Payment Status Not Available Yet</h2>

        <p>
          Your payment status will be displayed here
          after the secure booking and demo payment
          system is connected.
        </p>

        <div className="payment-order-details">
          <span>Order Reference</span>
          <strong>{orderId || 'Not available'}</strong>
        </div>

        <div className="payment-current-state">
          <span>Current Status</span>
          <strong>Not verified</strong>
        </div>

        <p className="payment-status-note">
          No payment has been confirmed on this page.
          Ticket issuance depends on backend verification.
        </p>

        <div className="payment-status-actions">
          <Link
            to="/booking-history"
            className="primary-button"
          >
            View Booking History
          </Link>

          <Link
            to="/events"
            className="secondary-button"
          >
            Explore Events
          </Link>
        </div>
      </div>
    </section>
  );
}

export default PaymentStatusPage;
