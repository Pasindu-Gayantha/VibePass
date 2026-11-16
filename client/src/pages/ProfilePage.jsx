
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './AuthPages.css';

function ProfilePage() {
  const { user, profile, role, signOut } = useAuth();
  const navigate = useNavigate();

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    if (loading) return;

    setError('');
    setLoading(true);

    try {
      const { error: logoutError } = await signOut();

      if (logoutError) {
        setError(logoutError.message);
        return;
      }

      navigate('/login', { replace: true });
    } catch {
      setError('Logout failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const displayName = profile?.full_name || 'VibePass User';

  const displayRole = role
    ? role.charAt(0).toUpperCase() + role.slice(1)
    : 'Not loaded';

  return (
    <section className="auth-page profile-page">
      <div className="auth-card profile-card">
        <div className="auth-heading">
          <span className="auth-tag">MY ACCOUNT</span>
          <h1>My Profile</h1>
          <p>Manage your VibePass account.</p>
        </div>

        <div className="profile-header">
          <div className="profile-avatar" aria-hidden="true">
            {displayName.charAt(0).toUpperCase()}
          </div>

          <div>
            <h2>{displayName}</h2>
            <span className="profile-role">
              {displayRole}
            </span>
          </div>
        </div>

        <div className="profile-information">
          <div className="profile-detail">
            <span>Full Name</span>
            <strong>
              {profile?.full_name || 'Not provided'}
            </strong>
          </div>

          <div className="profile-detail">
            <span>Email Address</span>
            <strong>
              {user?.email || 'Not available'}
            </strong>
          </div>

          <div className="profile-detail">
            <span>Phone Number</span>
            <strong>
              {profile?.phone || 'Not provided'}
            </strong>
          </div>

          <div className="profile-detail">
            <span>Account Role</span>
            <strong>{displayRole}</strong>
          </div>
        </div>

        <div className="profile-actions">
          {role === 'attendee' && (
            <Link
              to="/my-tickets"
              className="profile-link-button"
            >
              My Tickets
            </Link>
          )}

          {role === 'organizer' && (
            <Link
              to="/organizer/dashboard"
              className="profile-link-button"
            >
              My Proposal
            </Link>
          )}

          {role === 'admin' && (
            <Link
              to="/admin/dashboard"
              className="profile-link-button"
            >
              Admin Dashboard
            </Link>
          )}

          {error && (
            <p
              className="auth-alert auth-error"
              role="alert"
            >
              {error}
            </p>
          )}

          <button
            type="button"
            className="profile-logout-button"
            onClick={handleLogout}
            disabled={loading}
          >
            {loading ? 'Logging Out...' : 'Log Out'}
          </button>
        </div>
      </div>
    </section>
  );
}

export default ProfilePage;
