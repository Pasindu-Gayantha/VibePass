
import { Link } from 'react-router-dom';
import './BookingHistoryPage.css';

function BookingHistoryPage() {
  return (
    <section className="booking-history-page">

      {/* Page Heading */}
      <div className="history-header">
        <h1>Booking History</h1>

        <p>
          View your event bookings, payment details
          and issued tickets in one place.
        </p>
      </div>

      {/* Booking Information */}
      <div className="history-info">
        <h2>Your Bookings</h2>

        <p>
          Your completed booking records and event
          tickets will appear here after backend
          integration.
        </p>
      </div>

      {/* Payment Status Information */}
      <div className="history-status-info">
        <h2>Payment Status</h2>

        <p>
          Each processed booking will show its
          payment result.
        </p>

        <div className="history-status-list">
          <span className="history-paid">
            Paid
          </span>

          <span className="history-failed">
            Failed
          </span>
        </div>
      </div>

      {/* Empty State */}
      <div className="history-empty">
        <div
          className="history-icon"
          aria-hidden="true"
        >
          🎟️
        </div>

        <h2>No Booking Records Available Yet</h2>

        <p>
          After backend integration, your booked
          events, ticket details, QR codes and payment
          results will appear here.
        </p>

        <Link
          to="/events"
          className="history-explore-button"
        >
          Explore Events
          <span aria-hidden="true">→</span>
        </Link>
      </div>

      {/* Navigation */}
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
