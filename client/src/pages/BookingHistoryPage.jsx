
import { Link } from 'react-router-dom';
import './BookingHistoryPage.css';

function BookingHistoryPage() {
  return (
    <section className="booking-history-page">
      <div className="history-header">
        <p className="history-label">MY VIBEPASS</p>

        <h1>Booking History</h1>

        <p>
          View your previous event bookings and track
          their payment status.
        </p>
      </div>

      <div className="history-info">
        <h2>Your Bookings</h2>

        <p>
          Your booking records will appear here
          after the booking system is connected.
        </p>
      </div>

      <div className="history-status-info">
        <h2>Booking Payment Status</h2>

        <p>
          Each booking will have a payment status
          based on its processing result.
        </p>

        <div className="history-status-list">
          <span>Pending</span>
          <span>Demo Paid</span>
          <span>Failed</span>
          <span>Cancelled</span>
        </div>
      </div>

      <div className="history-empty">
        <div className="history-icon" aria-hidden="true">
           📅
        </div>

        <h2>Booking History Not Available Yet</h2>

        <p>
          Your actual booking records, ticket quantities
          and payment information will be available
          after backend integration.
        </p>

        <Link to="/events" className="primary-button">
          Explore Events
        </Link>
      </div>

      <div className="history-actions">
        <Link
          to="/my-tickets"
          className="secondary-button"
        >
          Back to My Tickets
        </Link>
      </div>
    </section>
  );
}

export default BookingHistoryPage;
