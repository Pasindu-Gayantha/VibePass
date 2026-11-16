
import { NavLink, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Navbar() {
  const { user, role } = useAuth();

  return (
    <header className="site-header">
      <Link to="/" className="brand-logo">
        VibePass
      </Link>

      <nav className="main-nav" aria-label="Main navigation">
        <NavLink to="/" end className="nav-link">
          Home
        </NavLink>

        <NavLink to="/events" className="nav-link">
          Events
        </NavLink>

        {role !== 'admin' && (
          <NavLink
            to="/organizer-inquiry"
            className="nav-link"
          >
            Host an Event
          </NavLink>
        )}

        <NavLink to="/offers" className="nav-link">
          Offers
        </NavLink>

        {user && role === 'attendee' && (
          <NavLink to="/my-tickets" className="nav-link">
            My Tickets
          </NavLink>
        )}

        {user && role === 'organizer' && (
          <NavLink
            to="/organizer/dashboard"
            className="nav-link"
          >
            My Proposals
          </NavLink>
        )}
      </nav>

      <div className="nav-actions">
        {role === 'admin' && (
          <Link
            to="/admin/dashboard"
            className="admin-button"
          >
            Admin Dashboard
          </Link>
        )}

        {role === 'organizer' && (
          <Link
            to="/organizer/dashboard"
            className="admin-button"
          >
            Organizer Dashboard
          </Link>
        )}

        {user ? (
          <Link to="/profile" className="login-button">
            My Profile
          </Link>
        ) : (
          <>
            <Link to="/login" className="login-button">
              Log In
            </Link>

            <Link to="/register" className="signup-button">
              Sign Up
            </Link>
          </>
        )}
      </div>
    </header>
  );
}

export default Navbar;
