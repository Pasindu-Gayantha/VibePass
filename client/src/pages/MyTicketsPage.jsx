
import { Link } from 'react-router-dom';
import './MyTicketsPage.css';

function MyTicketsPage() {
  return (
    <section className="my-tickets-page">
      <div className="my-tickets-header">
        <p className="my-tickets-label">MY VIBEPASS</p>
        <h1>My Tickets</h1>
        <p>
          View your booked events and access your
          issued tickets in one place.
        </p>
      </div>

      <div className="my-tickets-info">
        <h2>Your Event Tickets</h2>
        <p>
          After a booking is successfully completed,
          your issued tickets will appear here.
        </p>
      </div>

      <div className="my-tickets-empty">
        <div className="my-tickets-icon" aria-hidden="true">
          ♫
        </div>

        <h2>Tickets Are Not Available Yet</h2>

        <p>
          Ticket history and issued ticket details will
          be available after backend integration.
        </p>

        <Link to="/events" className="primary-button">
          Explore Events
        </Link>
      </div>

      <div className="my-tickets-actions">
        <Link
          to="/booking-history"
          className="secondary-button"
        >
          View Booking History
        </Link>
      </div>
    </section>
  );
}

export default MyTicketsPage;
