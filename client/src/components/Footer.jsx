
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Footer.css';

function Footer() {
  const { user, role } = useAuth();
  const isLoggedIn = Boolean(user);

  return (
    <footer className="site-footer">
      <div className="vibe-footer-container">
        <div className="vibe-footer-grid">

          {/* Brand */}
          <div className="vibe-footer-brand">
            <Link
              to="/"
              className="vibe-footer-logo"
              aria-label="VibePass Home"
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
              <span>VibePass</span>
            </Link>

            <p>
              Discover unforgettable events across
              Sri Lanka. Your next experience
              starts here.
            </p>

            <div className="vibe-footer-location">
              
              Sri Lanka (🇱🇰)
            </div>
          </div>

          {/* Explore */}
          <div className="vibe-footer-column">
            <h3>Explore</h3>

            <nav aria-label="Explore footer links">
              <Link to="/">Home</Link>
              <Link to="/events">Explore Events</Link>

              {role !== 'organizer' && (
                <Link to="/offers">Offers</Link>
              )}

              {role === 'attendee' && (
                <Link to="/my-tickets">My Tickets</Link>
              )}
            </nav>
          </div>

          {/* Account */}
          <div className="vibe-footer-column">
            <h3>My Account</h3>

            <nav aria-label="Account footer links">
              {!isLoggedIn ? (
                <>
                  <Link to="/login">Log In</Link>
                  <Link to="/register">
                    Create Account
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/profile">My Profile</Link>

                  {role === 'attendee' && (
                    <Link to="/booking-history">
                      Booking History
                    </Link>
                  )}

                  {role === 'organizer' && (
                    <>
                      <Link to="/organizer/dashboard">
                        My Proposals
                      </Link>

                      <Link to="/organizer-inquiry">
                        Host Your Event
                      </Link>
                    </>
                  )}

                  {role === 'admin' && (
                    <>
                      <Link to="/admin/dashboard">
                        Admin Dashboard
                      </Link>

                      <Link to="/admin/events">
                        Manage Events
                      </Link>
                    </>
                  )}
                </>
              )}
            </nav>
          </div>

          {/* Contact & Support */}
          <div className="vibe-footer-column vibe-footer-about">
            <h3>Contact & Support</h3>

            <p>
              Need help with your VibePass account,
              event bookings or event proposals?
              We're here to help.
            </p>

            <a
              href="mailto:pasindugayantha911@gmail.com"
              className="vibe-footer-contact-link"
            >
              ✉ pasindugayantha911@gmail.com
            </a>

            <div className="vibe-footer-info">
              <span aria-hidden="true">🌟</span>
              Your event experience matters.
            </div>
          </div>

        </div>

        <div className="vibe-footer-bottom">
          <p>
            © {new Date().getFullYear()} VibePass.
            All rights reserved.
          </p>

          <p>
            Discover. Experience. Remember.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
