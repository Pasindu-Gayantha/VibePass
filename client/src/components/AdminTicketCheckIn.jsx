
import { useRef, useState } from 'react';
import { supabase } from '../services/supabaseClient';
import { apiRequest } from '../services/apiClient';
import './AdminTicketCheckIn.css';

function AdminTicketCheckIn() {
  const [ticketCode, setTicketCode] = useState('');
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const requestLock = useRef(false);

  async function handleCheckIn(event) {
    event.preventDefault();

    if (requestLock.current) return;

    const code = ticketCode.trim().toLowerCase();

    setError('');
    setResult(null);

    if (!/^[0-9a-f]{32}$/.test(code)) {
      setError(
        'Please enter the complete 32-character Ticket Reference.'
      );
      return;
    }

    requestLock.current = true;
    setChecking(true);

    try {
      const { data, error: authError } =
        await supabase.auth.getSession();

      const token = data.session?.access_token;

      if (authError || !token) {
        throw new Error('Please log in as Admin.');
      }

      const response = await apiRequest('/tickets/check-in', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ticket_hash: code,
        }),
      });

      if (response.success !== true) {
        throw new Error('Ticket check-in was not confirmed.');
      }

      setResult(response);
    } catch (err) {
      setError(err.message || 'Ticket verification failed.');
    } finally {
      requestLock.current = false;
      setChecking(false);
    }
  }

  const field = {
    width: '100%',
    padding: '14px 16px',
    borderRadius: 10,
    border: '1px solid #785e8c',
    background: '#181321',
    color: 'white',
    fontSize: 15,
    boxSizing: 'border-box',
    fontFamily: 'monospace',
  };

  const button = {
    padding: '13px 20px',
    border: 0,
    borderRadius: 10,
    color: '#fff',
    background: 'linear-gradient(100deg,#e63a92,#963dc6)',
    fontWeight: 700,
    cursor: checking ? 'wait' : 'pointer',
  };

  return (
    <section
      className="admin-ticket-checkin"
      aria-labelledby="ticket-checkin-heading"
    >
      <div style={{ marginBottom: 20 }}>
        <h2 id="ticket-checkin-heading" style={{ marginBottom: 8 }}>
          🎟️ Manual Ticket Check-in
        </h2>

        <p style={{ color: '#d5c4df', lineHeight: 1.6 }}>
          Enter the unique Ticket Reference printed on the
          customer's PDF ticket to verify entry.
        </p>
      </div>

      <form onSubmit={handleCheckIn}>
        <label
          htmlFor="admin-ticket-code"
          style={{ display: 'block', marginBottom: 10 }}
        >
          Ticket Reference
        </label>

        <input
          id="admin-ticket-code"
          type="text"
          value={ticketCode}
          onChange={(event) => {
            setTicketCode(event.target.value);
            setError('');
            setResult(null);
          }}
          placeholder="Enter 32-character ticket code"
          autoComplete="off"
          spellCheck={false}
          maxLength={32}
          disabled={checking}
          style={field}
          required
        />

        <p style={{
          color: '#bcaacb',
          fontSize: 12,
          marginTop: 9,
        }}>
          Each reference is valid for one entry only.
        </p>

        <div style={{
          display: 'flex',
          gap: 12,
          marginTop: 18,
          flexWrap: 'wrap',
        }}>
          <button
            type="submit"
            disabled={checking || !ticketCode.trim()}
            style={{
              ...button,
              opacity: checking ? 0.65 : 1,
            }}
          >
            {checking ? 'Verifying...' : 'Verify & Check In'}
          </button>

          <button
            type="button"
            disabled={checking}
            onClick={() => {
              setTicketCode('');
              setResult(null);
              setError('');
            }}
            style={{
              ...button,
              background: 'transparent',
              border: '1px solid #785e8c',
            }}
          >
            Clear
          </button>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          style={{
            marginTop: 20,
            padding: 16,
            background: 'rgba(225,66,94,0.12)',
            border: '1px solid #d85c79',
            borderRadius: 10,
            color: '#ffb3c3',
          }}
        >
          <strong>Entry Denied / Verification Error</strong>
          <p style={{ marginBottom: 0 }}>{error}</p>
        </div>
      )}

      {result && (
        <div
          role="status"
          style={{
            marginTop: 20,
            padding: 20,
            background: 'rgba(35,170,108,0.12)',
            border: '1px solid #4cda8c',
            borderRadius: 12,
          }}
        >
          <h3 style={{
            color: '#8bedb7',
            marginTop: 0,
          }}>
            ✓ Entry Approved
          </h3>

          <p>
            {result.message || 'Ticket checked in successfully.'}
          </p>

          <p>
            <strong>Attendee:</strong>{' '}
            {result.ticket?.attendee ||
              result.attendee ||
              'Verified attendee'}
          </p>

          <p>
            <strong>Event:</strong>{' '}
            {result.ticket?.event || 'Verified ticket'}
          </p>

          <p>
            <strong>Booking Reference:</strong>{' '}
            {result.booking_reference ||
              'Available in booking records'}
          </p>
        </div>
      )}

      <p style={{
        color: '#bcaacb',
        fontSize: 12,
        marginTop: 22,
      }}>
        QR camera scanning can be added as a future enhancement.
      </p>
    </section>
  );
}

export default AdminTicketCheckIn;
