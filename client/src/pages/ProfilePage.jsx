
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function ProfilePage() {
  const { user, profile, role, signOut } = useAuth();
  const navigate = useNavigate();

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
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

  return (
    <section>
      <h1>My Profile</h1>

      <p>
        <strong>Name:</strong> {profile?.full_name || 'Not provided'}
      </p>

      <p>
        <strong>Email:</strong> {user?.email || 'Not available'}
      </p>

      <p>
        <strong>Role:</strong> {role || 'Not loaded'}
      </p>

      {error && <p role="alert">{error}</p>}

      <button
        type="button"
        onClick={handleLogout}
        disabled={loading}
      >
        {loading ? 'Logging out...' : 'Logout'}
      </button>
    </section>
  );
}

export default ProfilePage;
