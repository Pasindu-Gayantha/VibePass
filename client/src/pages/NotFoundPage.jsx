
import { Link } from 'react-router-dom';
import './NotFoundPage.css';

function NotFoundPage() {
  return (
    <section className="not-found-page">
      <div className="not-found-card">
        <p className="not-found-label">
          VIBEPASS
        </p>

        <div className="not-found-number">
          404
        </div>

        <h1>Page Not Found</h1>

        <p className="not-found-description">
          Sorry, the page you are looking for does not exist
          or may have been moved.
        </p>

        <div className="not-found-actions">
          <Link to="/" className="primary-button">
            Back to Home
          </Link>

          <Link to="/events" className="secondary-button">
            Explore Events
          </Link>
        </div>
      </div>
    </section>
  );
}

export default NotFoundPage;
