
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './AuthPages.css';

function RegisterPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [accountType, setAccountType] = useState('attendee');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRegister(e) {
    e.preventDefault();

    if (loading) return;

    setError('');
    setMessage('');

    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }

    // Validate and normalize the phone number
    const cleanPhone = phone.replace(/[\s-]/g, '');

    const normalizedPhone = /^07\d{8}$/.test(cleanPhone)
      ? '+94' + cleanPhone.slice(1)
      : cleanPhone;

    if (!/^\+947\d{8}$/.test(normalizedPhone)) {
      setError('Please enter a valid Sri Lankan mobile number.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setLoading(true);

    try {
      const { data, error: signupError } = await signUp(
        fullName.trim(),
        email.trim().toLowerCase(),
        password,
        accountType,
        normalizedPhone
      );

      if (signupError) {
        const duplicateEmail =
          signupError.code === 'user_already_exists' ||
          signupError.code === 'email_exists' ||
          /already registered|already exists/i.test(
            signupError.message || ''
          );

        setError(
          duplicateEmail
            ? 'An account already exists with this email. Please log in instead.'
            : signupError.message
        );

        return;
      }

      // Automatically logged in when signup returns a session
      if (data?.session) {
        navigate(
          accountType === 'organizer'
            ? '/organizer/dashboard'
            : '/profile',
          { replace: true }
        );
      } else {
        setMessage(
          'Account created, but automatic login is not available. Please check your signup settings or log in.'
        );
      }
    } catch {
      setError('Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <div className="auth-heading">
          <span className="auth-tag">JOIN VIBEPASS</span>
          <h1>Create Your Account</h1>
          <p>Discover events and create amazing experiences.</p>
        </div>

        <form className="auth-form" onSubmit={handleRegister}>
          <fieldset
            className="account-type-fieldset"
            disabled={loading}
          >
            <legend>Choose Your Account Type</legend>

            <div className="account-type-grid">
              <label
                className={`account-type-card ${
                  accountType === 'attendee' ? 'selected' : ''
                }`}
              >
                <input
                  type="radio"
                  name="accountType"
                  value="attendee"
                  checked={accountType === 'attendee'}
                  onChange={() => setAccountType('attendee')}
                />

                <strong>Attendee</strong>

                <span className="account-type-description">
                  Discover events and book tickets
                </span>
              </label>

              <label
                className={`account-type-card ${
                  accountType === 'organizer' ? 'selected' : ''
                }`}
              >
                <input
                  type="radio"
                  name="accountType"
                  value="organizer"
                  checked={accountType === 'organizer'}
                  onChange={() => setAccountType('organizer')}
                />

                <strong>Organizer</strong>

                <span className="account-type-description">
                  Host events and submit proposals
                </span>
              </label>
            </div>

            {accountType === 'organizer' && (
              <p className="account-type-note">
                Organizer accounts can submit event proposals.
                Events are published only after Admin approval.
              </p>
            )}
          </fieldset>

          <div className="auth-field">
            <label htmlFor="register-name">Full Name</label>
            <input
              id="register-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              autoComplete="name"
              required
              disabled={loading}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="register-email">
              Email Address
            </label>
            <input
              id="register-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              autoComplete="email"
              required
              disabled={loading}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="register-phone">
              Phone Number
            </label>
            <input
              id="register-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="07XXXXXXXX"
              autoComplete="tel"
              inputMode="tel"
              maxLength={12}
              required
              disabled={loading}
            />
            <small>Enter a Sri Lankan mobile number.</small>
          </div>

          <div className="auth-field">
            <label htmlFor="register-password">
              Password
            </label>
            <input
              id="register-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a password"
              autoComplete="new-password"
              minLength={8}
              required
              disabled={loading}
            />
            <small>Use at least 8 characters.</small>
          </div>

          <div className="auth-field">
            <label htmlFor="register-confirm">
              Confirm Password
            </label>
            <input
              id="register-confirm"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              autoComplete="new-password"
              minLength={8}
              required
              disabled={loading}
            />
          </div>

          {error && (
            <p className="auth-alert auth-error" role="alert">
              {error}
            </p>
          )}

          {message && (
            <p className="auth-alert auth-success" role="status">
              {message}
            </p>
          )}

          <button
            className="auth-submit"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account?{' '}
          <Link to="/login">Log In</Link>
        </p>
      </div>
    </section>
  );
}

export default RegisterPage;
