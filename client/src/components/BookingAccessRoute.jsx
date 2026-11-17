
import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './BookingAccessRoute.css';

function BookingAccessRoute() {
  const { user, role, loading } = useAuth();

  if (loading || (user && !role)) {
    return (
      <section className="booking-access-page">
        <p role="status">Checking account access...</p>
      </section>
    );
  }

  // Guests are handled by the existing ProtectedRoute.
  if (!user) {
    return <Outlet />;
  }

  // Only attendee accounts can continue.
  if (role === 'attendee') {
    return <Outlet />;
  }

  // Organizer and admin accounts cannot book tickets.
  return (
    <section className="booking-access-page">
      <div className="booking-access-card">
        <div
          className="booking-access-icon"
          aria-hidden="true"
        >
          !
        </div>

        <span className="booking-access-label">
          ACCOUNT RESTRICTION
        </span>

        <h1>Booking Not Available</h1>

        <p>
          Ticket booking is only available for
          Attendee accounts.
        </p>

        {role === 'organizer' ? (
          <p>
            Your Organizer account is designed for
            submitting and managing event proposals.
            To book tickets, please log in using
            a separate Attendee account.
          </p>
        ) : (
          <p>
            Your current account cannot book tickets.
            Please use an Attendee account to continue.
          </p>
        )}

        <div className="booking-access-actions">
          <Link
            to="/events"
            className="booking-access-primary"
          >
            Back to Events
          </Link>

          <Link
            to={role === 'organizer'
              ? '/organizer/dashboard'
              : '/profile'}
            className="booking-access-secondary"
          >
            {role === 'organizer'
              ? 'My Proposals'
              : 'My Profile'}
          </Link>
        </div>
      </div>
    </section>
  );
}

export default BookingAccessRoute;
