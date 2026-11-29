
import { useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

function NavIcon({ name }) {
  const paths = {
    home: (
      <>
        <path d="m3 10 9-7 9 7" />
        <path d="M5 9v12h14V9" />
        <path d="M9 21v-7h6v7" />
      </>
    ),
    events: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M7 3v4M17 3v4M3 10h18" />
      </>
    ),
    offers: (
      <>
        <path d="M20 13 12 21 3 12V4h8z" />
        <circle cx="7.5" cy="8.5" r="1" />
      </>
    ),
    host: (
      <>
        <rect x="3" y="8" width="18" height="13" rx="2" />
        <path d="M8 8V5a4 4 0 0 1 8 0v3" />
        <path d="M12 12v5M9.5 14.5h5" />
      </>
    ),
    ticket: (
      <>
        <path d="M3 8a2 2 0 0 0 0 4v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4a2 2 0 0 0 0-4V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z" />
        <path d="M12 5v2M12 10v2M12 15v2" />
      </>
    ),
    dashboard: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    login: (
      <>
        <path d="M10 17l5-5-5-5M15 12H3" />
        <path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" />
      </>
    ),
  };

  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="nav-icon"
    >
      {paths[name]}
    </svg>
  );
}

function Navbar() {
  const { user, role } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, user, role]);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className="site-header">
      <Link
        to="/"
        className="brand-logo"
        onClick={closeMenu}
      >
        <span className="brand-symbol" aria-hidden="true">
          <svg
            width="23"
            height="23"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M2 10v4M6 6v12M10 9v6M14 3v18M18 7v10M22 10v4" />
          </svg>
        </span>
        VibePass
      </Link>

      <button
        type="button"
        className="mobile-menu-button"
        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={menuOpen}
        aria-controls="vibepass-navigation"
        onClick={() => setMenuOpen((open) => !open)}
      >
        {menuOpen ? '✕' : '☰'}
      </button>

      <div
        id="vibepass-navigation"
        className={`navbar-content ${menuOpen ? 'menu-open' : ''}`}
      >
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink
            to="/"
            end
            className="nav-link"
            onClick={closeMenu}
          >
            <NavIcon name="home" />
            Home
          </NavLink>

          <NavLink
            to="/events"
            className="nav-link"
            onClick={closeMenu}
          >
            <NavIcon name="events" />
            Events
          </NavLink>

          {user && role === 'organizer' && (
            <NavLink
             to="/organizer-inquiry"
             className="nav-link"
            >
              Host an Event
            </NavLink>
          )}

          {role !== 'organizer' && (
            <NavLink
             to="/offers"
             className="nav-link"
             onClick={closeMenu}
            >
              <NavIcon name="offers" />
              Offers
            </NavLink>
          )}

          {user && role === 'attendee' && (
            <NavLink
              to="/my-tickets"
              className="nav-link"
              onClick={closeMenu}
            >
              <NavIcon name="ticket" />
              My Tickets
            </NavLink>
          )}

          {user && role === 'organizer' && (
            <NavLink
              to="/organizer/dashboard"
              className="nav-link"
              onClick={closeMenu}
            >
              <NavIcon name="dashboard" />
              My Proposals
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          {user && role === 'admin' && (
            <Link
              to="/admin/dashboard"
              className="admin-button"
              onClick={closeMenu}
            >
              <NavIcon name="dashboard" />
              Admin Dashboard
            </Link>
          )}

          {user && role === 'organizer' && (
            <Link
              to="/organizer/dashboard"
              className="admin-button"
              onClick={closeMenu}
            >
              <NavIcon name="dashboard" />
              Organizer Dashboard
            </Link>
          )}

          {user ? (
            <Link
              to="/profile"
              className="login-button"
              onClick={closeMenu}
            >
              <NavIcon name="user" />
              My Profile
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="login-button"
                onClick={closeMenu}
              >
                <NavIcon name="login" />
                Log In
              </Link>

              <Link
                to="/register"
                className="signup-button"
                onClick={closeMenu}
              >
                <NavIcon name="user" />
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
