
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabaseClient';

import './AuthPages.css';
import './ProfilePage.css';

function ProfilePage() {
  const { user, profile, role, signOut } = useAuth();
  const navigate = useNavigate();

  const [details, setDetails] = useState({
    full_name: profile?.full_name || '',
    phone: profile?.phone || '',
  });

  const [fullName, setFullName] = useState(
    profile?.full_name || ''
  );

  const [phone, setPhone] = useState(
    profile?.phone || ''
  );

  const [isEditing, setIsEditing] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Load the latest profile from Supabase
  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!user?.id) {
        if (active) setLoadingProfile(false);
        return;
      }

      setLoadingProfile(true);

      const { data, error: fetchError } = await supabase
        .from('user_profiles')
        .select('full_name, phone')
        .eq('id', user.id)
        .maybeSingle();

      if (!active) return;

      if (fetchError) {
        setError('Could not load your latest profile.');
      } else if (data) {
        const latest = {
          full_name: data.full_name || '',
          phone: data.phone || '',
        };

        setDetails(latest);
        setFullName(latest.full_name);
        setPhone(latest.phone);
      } else {
        setError('Your profile record was not found.');
      }

      setLoadingProfile(false);
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [user?.id]);

  // Open edit form
  function handleEdit() {
    setFullName(details.full_name);
    setPhone(details.phone);
    setError('');
    setSuccess('');
    setIsEditing(true);
  }

  // Cancel editing
  function handleCancel() {
    setFullName(details.full_name);
    setPhone(details.phone);
    setError('');
    setIsEditing(false);
  }

  // Save profile changes
  async function handleSave(e) {
    e.preventDefault();

    if (saving) return;

    setError('');
    setSuccess('');

    const cleanName = fullName.trim();

    const cleanPhone = phone
      .trim()
      .replace(/[\s-]/g, '');

    if (
      cleanName.length < 2 ||
      cleanName.length > 100
    ) {
      setError(
        'Please enter a valid full name (2-100 characters).'
      );
      return;
    }

    const phonePattern = /^(?:07\d{8}|\+947\d{8})$/;

    if (!phonePattern.test(cleanPhone)) {
      setError(
        'Enter a valid phone number, e.g. 0771234567.'
      );
      return;
    }

    if (!user?.id) {
      setError('Please log in again.');
      return;
    }

    setSaving(true);

    try {
      const { data, error: updateError } = await supabase
        .from('user_profiles')
        .update({
          full_name: cleanName,
          phone: cleanPhone,
        })
        .eq('id', user.id)
        .select('full_name, phone')
        .single();

      if (updateError) throw updateError;

      const updated = {
        full_name: data.full_name || '',
        phone: data.phone || '',
      };

      setDetails(updated);
      setFullName(updated.full_name);
      setPhone(updated.phone);

      setIsEditing(false);
      setSuccess('Profile updated successfully.');
    } catch (err) {
      console.error('Profile update error:', {
        code: err?.code,
        message: err?.message,
        details: err?.details,
      });

      setError(
        err?.message ||
          'Could not save your profile. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  }

  // Log out
  async function handleLogout() {
    if (loggingOut) return;

    setError('');
    setLoggingOut(true);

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
      setLoggingOut(false);
    }
  }

  const displayName =
    details.full_name || 'VibePass User';

  const displayRole = role
    ? role.charAt(0).toUpperCase() + role.slice(1)
    : 'Not loaded';

  return (
    <section className="auth-page profile-page">
      <div className="auth-card profile-card">

        {/* PAGE HEADER */}
        <div className="auth-heading">
          <span className="auth-tag">
            MY ACCOUNT
          </span>

          <h1>My Profile</h1>

          <p>
            View and manage your VibePass account.
          </p>
        </div>

        {/* PROFILE HEADER */}
        <div className="profile-header">
          <div
            className="profile-avatar"
            aria-hidden="true"
          >
            {displayName.charAt(0).toUpperCase()}
          </div>

          <div>
            <h2>{displayName}</h2>

            <span className="profile-role">
              {displayRole}
            </span>
          </div>
        </div>

        {/* LOADING MESSAGE */}
        {loadingProfile && (
          <p className="profile-loading" role="status">
            Loading your profile...
          </p>
        )}

        {/* EDIT BUTTON */}
        {!isEditing && !loadingProfile && (
          <button
            type="button"
            className="profile-edit-button"
            onClick={handleEdit}
          >
            ✎ Edit Profile
          </button>
        )}

        {/* EDIT FORM */}
        {isEditing ? (
          <form
            className="profile-edit-form"
            onSubmit={handleSave}
          >
            <div className="profile-form-field">
              <label htmlFor="profile-name">
                Full Name
              </label>

              <input
                id="profile-name"
                type="text"
                value={fullName}
                onChange={(e) =>
                  setFullName(e.target.value)
                }
                maxLength={100}
                autoComplete="name"
                required
              />
            </div>

            <div className="profile-form-field">
              <label htmlFor="profile-email">
                Email Address
              </label>

              <input
                id="profile-email"
                type="email"
                value={user?.email || ''}
                readOnly
                aria-readonly="true"
              />

              <small>Email cannot be changed here.</small>
            </div>

            <div className="profile-form-field">
              <label htmlFor="profile-phone">
                Phone Number
              </label>

              <input
                id="profile-phone"
                type="tel"
                value={phone}
                onChange={(e) =>
                  setPhone(e.target.value)
                }
                placeholder="0771234567"
                autoComplete="tel"
                required
              />
            </div>

            <div className="profile-form-field">
              <label htmlFor="profile-role">
                Account Role
              </label>

              <input
                id="profile-role"
                type="text"
                value={displayRole}
                readOnly
                aria-readonly="true"
              />
            </div>

            <div className="profile-form-actions">
              <button
                type="submit"
                className="profile-save-button"
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>

              <button
                type="button"
                className="profile-cancel-button"
                onClick={handleCancel}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          /* PROFILE INFORMATION */
          <div className="profile-information">
            <div className="profile-detail">
              <span>Full Name</span>
              <strong>
                {details.full_name || 'Not provided'}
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
                {details.phone || 'Not provided'}
              </strong>
            </div>

            <div className="profile-detail">
              <span>Account Role</span>
              <strong>{displayRole}</strong>
            </div>
          </div>
        )}

        {/* MESSAGES */}
        {error && (
          <p
            className="profile-message profile-error"
            role="alert"
          >
            {error}
          </p>
        )}

        {success && (
          <p
            className="profile-message profile-success"
            role="status"
          >
            {success}
          </p>
        )}

        {/* ACCOUNT ACTIONS */}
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
              My Proposals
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

          <button
            type="button"
            className="profile-logout-button"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            {loggingOut
              ? 'Logging Out...'
              : 'Log Out'}
          </button>
        </div>
      </div>
    </section>
  );
}

export default ProfilePage;
