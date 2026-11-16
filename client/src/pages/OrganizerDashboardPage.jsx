
import { Link } from 'react-router-dom';
import './OrganizerDashboardPage.css';

function OrganizerDashboardPage() {
  return (
    <section className="proposals-page">
      <div className="proposals-header">
        <div>
          <p className="proposals-label">ORGANIZER PORTAL</p>
          <h1>My Proposals</h1>
          <p>
            Manage your event proposals and track
            their approval status.
          </p>
        </div>

        <Link
          to="/organizer-inquiry"
          className="primary-button"
        >
          Submit New Proposal
        </Link>
      </div>

      <div className="proposals-info">
        <h2>Proposal Review Process</h2>
        <p>
          Your submitted event proposals will be
          reviewed by the VibePass Admin team.
        </p>

        <div className="proposal-status-list">
          <span>Pending Review</span>
          <span>Approved</span>
          <span>Rejected</span>
        </div>
      </div>

      <div className="proposals-empty">
        <h2>Your Event Proposals</h2>

        <p>
          Proposal tracking will be available after
          backend integration.
        </p>

        <p>
          Once connected, your proposals and their
          actual review statuses will appear here.
        </p>

        <Link
          to="/organizer-inquiry"
          className="secondary-button"
        >
          Go to Proposal Form
        </Link>
      </div>
    </section>
  );
}

export default OrganizerDashboardPage;
