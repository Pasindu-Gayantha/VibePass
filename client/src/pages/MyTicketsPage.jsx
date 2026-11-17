
import { Link } from 'react-router-dom';
import './MyTicketsPage.css';

function MyTicketsPage() {
  return (
    <section className="my-tickets-page">
      {/* Page Header */}
      <div className="my-tickets-header">
        

        <h1>My Tickets</h1>

        <p>
          View your booked events and access your
          issued tickets in one place.
        </p>
      </div>

      {/* Tickets Information */}
      <div className="my-tickets-info">
        <div className="my-tickets-info-icon">
          <span aria-hidden="true">🎫</span>
        </div>

        <div>
          <h2>Your Event Tickets</h2>

          <p>
            Once a booking is completed and tickets
            are issued, your ticket details will
            appear here.
          </p>
        </div>
      </div>

      {/* Empty State */}
      <div className="my-tickets-empty">
        <div
          className="my-tickets-icon"
          aria-hidden="true"
        >
          🎟️
        </div>

        <h2>Tickets Are Not Available Yet</h2>

        <p>
          Your actual issued tickets and booking
          details will be available after backend
          integration. You can explore upcoming
          events in the meantime.
        </p>

        <Link
          to="/events"
          className="my-tickets-explore-button"
        >
          Explore Events
          <span aria-hidden="true">→</span>
        </Link>
      </div>

      {/* Booking History */}
      <div className="my-tickets-actions">
        <Link
          to="/booking-history"
          className="my-tickets-history-button"
        >
          View Booking History
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}

export default MyTicketsPage;
