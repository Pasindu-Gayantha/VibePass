
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import { apiRequest } from '../services/apiClient';
import './MyTicketsPage.css';

function formatDate(value) {
  if (!value) return 'Date not available';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Date not available';
  }

  return date.toLocaleString('en-LK', {
    timeZone: 'Asia/Colombo',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function MyTicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadingId, setDownloadingId] = useState(null);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const { data, error: authError } =
        await supabase.auth.getSession();

      const token = data.session?.access_token;

      if (authError || !token) {
        throw new Error('Please log in to view your tickets.');
      }

      const result = await apiRequest('/tickets/my', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const issuedTickets = Array.isArray(result.data)
        ? result.data
        : [];

      setTickets(
        issuedTickets.filter(
          (ticket) =>
            ticket.orders?.payment_status === 'demo_paid'
        )
      );
    } catch (err) {
      setError(err.message || 'Could not load tickets.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  async function downloadTicket(ticket) {
    if (downloadingId) return;

    setDownloadingId(ticket.id);
    setError('');

    try {
      if (
        ticket.orders?.payment_status !== 'demo_paid' ||
        !/^[0-9a-f]{32}$/i.test(ticket.ticket_hash || '')
      ) {
        throw new Error('This ticket is not ready for download.');
      }

      const [{ jsPDF }, qrModule] = await Promise.all([
        import('jspdf'),
        import('qrcode'),
      ]);

      const QRCode = qrModule.default;

      const order = ticket.orders;
      const tier = ticket.ticket_tiers;
      const event = tier?.events;

      const qrImage = await QRCode.toDataURL(
        ticket.ticket_hash,
        {
          width: 350,
          margin: 2,
          errorCorrectionLevel: 'H',
        }
      );

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a5',
      });

      const pageWidth = pdf.internal.pageSize.getWidth();

      // Background
      pdf.setFillColor(18, 13, 29);
      pdf.rect(0, 0, pageWidth, 210, 'F');

      // Branding
      pdf.setFillColor(42, 30, 57);
      pdf.roundedRect(9, 9, pageWidth - 18, 192, 5, 5, 'F');

      pdf.setTextColor(242, 80, 169);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(24);
      pdf.text('VibePass', pageWidth / 2, 25, {
        align: 'center',
      });

      pdf.setTextColor(220, 197, 235);
      pdf.setFontSize(10);
      pdf.text('OFFICIAL DEMO EVENT TICKET', pageWidth / 2, 33, {
        align: 'center',
      });

      pdf.setDrawColor(125, 80, 150);
      pdf.line(17, 40, pageWidth - 17, 40);

      // Event name
      pdf.setFontSize(17);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(255, 255, 255);

      const titleLines = pdf.splitTextToSize(
        event?.title || 'Event Ticket',
        pageWidth - 38
      );

      pdf.text(titleLines.slice(0, 2), pageWidth / 2, 51, {
        align: 'center',
      });

      function detail(label, value, y) {
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(187, 168, 205);
        pdf.setFontSize(9);
        pdf.text(label, 20, y);

        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(255, 255, 255);

        const text = String(value || 'Not available');
        const lines = pdf.splitTextToSize(text, pageWidth - 55);

        pdf.text(lines.slice(0, 2), 54, y);
      }

      detail('Date', formatDate(event?.event_date), 76);
      detail('Venue', event?.venue, 87);
      detail('Ticket Type', tier?.tier_name, 98);
      detail('Attendee', order?.customer_name, 109);
      detail('Reference', order?.booking_reference, 120);

      // QR section
      pdf.setFillColor(255, 255, 255);
      pdf.roundedRect(pageWidth / 2 - 23, 129, 46, 46, 3, 3, 'F');
      pdf.addImage(
        qrImage,
        'PNG',
        pageWidth / 2 - 21,
        131,
        42,
        42
      );

      pdf.setTextColor(220, 197, 235);
      pdf.setFontSize(9);
      pdf.setFont('helvetica', 'bold');

      pdf.text('SCAN AT EVENT ENTRY', pageWidth / 2, 181, {
        align: 'center',
      });

      pdf.setFontSize(8);
      pdf.setFont('helvetica', 'normal');

      pdf.text(
        ticket.is_checked_in
          ? 'Ticket already checked in'
          : 'Valid for one entry only',
        pageWidth / 2,
        190,
        { align: 'center' }
      );
      pdf.setTextColor(255, 255, 255);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8);

      pdf.text(
        `Ticket Reference: ${ticket.ticket_hash}`,
        pageWidth / 2,
        198,
        { align: 'center' }
      );
      pdf.setTextColor(155, 140, 172);
      pdf.text(
        'VibePass - Uni WAD Project',
        pageWidth / 2,
        205,
        { align: 'center' }
      );

      const safeReference = String(
        order?.booking_reference || 'booking'
      ).replace(/[^a-zA-Z0-9-]/g, '');

      const safeId = String(ticket.id).slice(0, 8);

      pdf.save(`VibePass-${safeReference}-${safeId}.pdf`);
    } catch (err) {
      setError(err.message || 'Could not generate PDF.');
    } finally {
      setDownloadingId(null);
    }
  }

  const cardStyle = {
    background: '#282136',
    border: '1px solid #514064',
    borderRadius: 15,
    padding: 24,
    marginBottom: 18,
  };

  const buttonStyle = {
    display: 'inline-flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    padding: '12px 18px',
    border: 'none',
    borderRadius: 9,
    background: 'linear-gradient(110deg, #e83e87, #9c38c6)',
    color: 'white',
    fontWeight: 800,
    fontSize: 13,
    cursor: 'pointer',
  };

  return (
    <section className="my-tickets-page">
      <div className="my-tickets-header">
        <h1>My Tickets</h1>
        <p>
          View your booked events and download
          your issued PDF tickets.
        </p>
      </div>

      <div className="my-tickets-info">
        <div className="my-tickets-info-icon">
          <span aria-hidden="true">🎫</span>
        </div>

        <div>
          <h2>Your Event Tickets</h2>
          <p>
            All successfully paid event tickets
            are available below.
          </p>
        </div>
      </div>

      {loading && (
        <div className="my-tickets-empty">
          <p role="status">Loading your tickets...</p>
        </div>
      )}

      {error && (
        <div
          className="my-tickets-empty"
          role="alert"
          style={{ color: '#ff9eaf' }}
        >
          <p>{error}</p>
          <button
            type="button"
            style={buttonStyle}
            onClick={loadTickets}
          >
            Refresh Tickets
          </button>
        </div>
      )}

      {!loading && !error && tickets.length === 0 && (
        <div className="my-tickets-empty">
          <div className="my-tickets-icon" aria-hidden="true">
            🎟️
          </div>

          <h2>No Tickets Available Yet</h2>

          <p>
            Your tickets will appear here after
            successful demo payment.
          </p>

          <Link
            to="/events"
            className="my-tickets-explore-button"
          >
            Explore Events →
          </Link>
        </div>
      )}

      {!loading && tickets.map((ticket, index) => {
        const order = ticket.orders;
        const tier = ticket.ticket_tiers;
        const event = tier?.events;

        return (
          <div key={ticket.id} style={cardStyle}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              flexWrap: 'wrap',
              gap: 12,
              marginBottom: 20,
            }}>
              <div>
                <h2 style={{ margin: '0 0 8px' }}>
                  {event?.title || 'Event Ticket'}
                </h2>

                <p style={{
                  color: '#d5c4df',
                  fontSize: 13,
                  margin: 0,
                }}>
                  Ticket #{index + 1}
                </p>
              </div>

              <span style={{
                color: ticket.is_checked_in
                  ? '#edc48e'
                  : '#8bedb7',
                background: 'rgba(38,178,105,0.12)',
                border: '1px solid #576c66',
                padding: '8px 14px',
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 800,
              }}>
                {ticket.is_checked_in
                  ? 'Checked In'
                  : 'Valid Ticket'}
              </span>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns:
                'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 14,
              color: '#d5c4df',
              fontSize: 13,
              lineHeight: 1.7,
            }}>
              <div>
                <strong>Ticket Type:</strong>{' '}
                {tier?.tier_name || 'General'}
              </div>

              <div>
                <strong>Attendee:</strong>{' '}
                {order?.customer_name || 'Not available'}
              </div>

              <div>
                <strong>Date:</strong>{' '}
                {formatDate(event?.event_date)}
              </div>

              <div>
                <strong>Venue:</strong>{' '}
                {event?.venue || 'Not available'}
              </div>

              <div>
                <strong>Booking Reference:</strong>{' '}
                {order?.booking_reference || 'N/A'}
              </div>

              <div>
                <strong>Payment:</strong> Paid
              </div>
            </div>

            <div style={{
              marginTop: 22,
              display: 'flex',
              gap: 12,
              flexWrap: 'wrap',
            }}>
              <button
                type="button"
                onClick={() => downloadTicket(ticket)}
                disabled={downloadingId !== null}
                style={{
                  ...buttonStyle,
                  opacity: downloadingId !== null ? 0.6 : 1,
                }}
              >
                {downloadingId === ticket.id
                  ? 'Generating PDF...'
                  : '↓ Download PDF Ticket'}
              </button>

              <Link
                to={`/payment-status/${order.id}`}
                className="my-tickets-history-button"
              >
                Booking Details
              </Link>
            </div>
          </div>
        );
      })}

      <div className="my-tickets-actions">
        <Link
          to="/booking-history"
          className="my-tickets-history-button"
        >
          View Booking History →
        </Link>
      </div>
    </section>
  );
}

export default MyTicketsPage;
