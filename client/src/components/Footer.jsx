
import { Link } from 'react-router-dom';

function Footer() {
  return (
    <footer className="site-footer">
      <p>&copy; {new Date().getFullYear()} VibePass</p>

      <nav aria-label="Footer navigation">
        <Link to="/">Home</Link>
        <Link to="/events">Events</Link>
        <Link to="/offers">Offers</Link>
        <Link to="/organizer-inquiry">Host an Event</Link>
      </nav>

      <p>Event experiences made simple.</p>
    </footer>
  );
}

export default Footer;
