
import './AdminDashboardPage.css';

const adminSections = [
  {
    title: 'Event Management',
    description:
      'Review, publish and manage events available on VibePass.',
    status: 'Backend integration pending',
  },
  {
    title: 'Organizer Proposals',
    description:
      'Review event proposals submitted by organizers and approve or reject them.',
    status: 'Backend integration pending',
  },
  {
    title: 'User Management',
    description:
      'View registered users and manage authorized account roles.',
    status: 'Backend integration pending',
  },
  {
    title: 'Bookings & Tickets',
    description:
      'Monitor booking records, demo payments and issued tickets.',
    status: 'Backend integration pending',
  },
];

function AdminDashboardPage() {
  return (
    <section className="admin-page">
      <div className="admin-page-header">
        <p className="admin-page-label">VIBEPASS ADMIN PORTAL</p>

        <h1>Admin Dashboard</h1>

        <p>
          Manage events, review organizer proposals and
          oversee the VibePass platform.
        </p>
      </div>

      <div className="admin-overview">
        <h2>Platform Overview</h2>

        <p>
          Live statistics will appear after secure
          backend integration.
        </p>

        <div className="admin-stats-grid">
          <div className="admin-stat-card">
            <span>Total Events</span>
            <strong>—</strong>
            <small>Not loaded</small>
          </div>

          <div className="admin-stat-card">
            <span>Registered Users</span>
            <strong>—</strong>
            <small>Not loaded</small>
          </div>

          <div className="admin-stat-card">
            <span>Pending Proposals</span>
            <strong>—</strong>
            <small>Not loaded</small>
          </div>

          <div className="admin-stat-card">
            <span>Total Bookings</span>
            <strong>—</strong>
            <small>Not loaded</small>
          </div>
        </div>
      </div>

      <div className="admin-management">
        <h2>Management Center</h2>

        <p>
          Administrative tools will be available
          after backend integration.
        </p>

        <div className="admin-management-grid">
          {adminSections.map((section) => (
            <article
              className="admin-management-card"
              key={section.title}
            >
              <h3>{section.title}</h3>

              <p>{section.description}</p>

              <span className="admin-section-status">
                {section.status}
              </span>
            </article>
          ))}
        </div>
      </div>

      <div className="admin-notice">
        <h2>Admin Security</h2>

        <p>
          Admin actions require authorized access.
          Event publishing, proposal approval and role
          management must be verified by the backend.
        </p>
      </div>
    </section>
  );
}

export default AdminDashboardPage;
