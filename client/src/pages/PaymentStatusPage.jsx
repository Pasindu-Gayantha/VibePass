
import { Link, useParams } from 'react-router-dom';
import './PaymentStatusPage.css';

function PaymentStatusPage() {
  const { orderId } = useParams();

  return (
    <section className="payment-status-page">
      {/* Header */}
      <div className="payment-status-header">
        <p className="payment-status-label">
          VIBEPASS PAYMENT
        </p>

        <h1>Payment Status</h1>

        <p>
          View the payment verification status of
          your event ticket booking.
        </p>
      </div>

      {/* Payment Status Card */}
      <div className="payment-status-card">
        <div
          className="payment-status-symbol"
          aria-hidden="true"
        >
          ?
        </div>

        <span className="payment-status-badge">
          Not Verified
        </span>

        <h2>Payment Verification Unavailable</h2>

        <p className="payment-status-description">
          Payment verification is not available yet.
          Your booking status will appear here once
          the secure backend is connected.
        </p>

        {/* Order Details */}
        <div className="payment-order-information">
          <div className="payment-order-details">
            <span>Order Reference</span>

            <strong>
              {orderId || 'Not available'}
            </strong>
          </div>

          <div className="payment-current-state">
            <span>Current Status</span>

            <strong>Not Verified</strong>
          </div>
        </div>

        {/* Information Note */}
        <p className="payment-status-note">
          No payment has been confirmed on this page.
          Ticket issuance requires successful backend
          verification.
        </p>

        {/* Action Buttons */}
        <div className="payment-status-actions">
          <Link
            to="/booking-history"
            className="payment-history-button"
          >
            View Booking History
            <span aria-hidden="true">→</span>
          </Link>

          <Link
            to="/events"
            className="payment-events-button"
          >
            Explore Events
          </Link>
        </div>
      </div>
    </section>
  );
}

export default PaymentStatusPage;
