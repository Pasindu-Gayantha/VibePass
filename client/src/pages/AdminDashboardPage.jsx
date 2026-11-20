
import { Link } from 'react-router-dom';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabaseClient';
import { apiRequest } from '../services/apiClient';
import AdminTicketCheckIn from '../components/AdminTicketCheckIn';
import './AdminDashboardPage.css';

const adminSections = [
  {
    title: 'Event Management',
    description: 'Review published events and manage event listings.',
  },
  {
    title: 'User Management',
    description: 'Manage registered accounts and authorized roles.',
  },
  {
    title: 'Bookings & Tickets',
    description: 'Monitor bookings, payments and issued tickets.',
  },
];

const categoryNames = {
  'live-concerts': 'Live Concerts',
  'concerts': 'Concerts',
  'edm-festivals': 'EDM Festivals',
  'acoustic-nights': 'Acoustic Nights',
  'dj-nightlife': 'DJ & Nightlife',
};

function formatDate(value) {
  if (!value) return 'Not provided';

  const date = new Date(`${value}T12:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString('en-LK', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatSubmitted(value) {
  if (!value) return 'Not available';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Not available';
  }

  return date.toLocaleString('en-LK', {
    timeZone: 'Asia/Colombo',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function formatPrice(value) {
  if (value === null || value === undefined) {
    return 'Not provided';
  }

  const price = Number(value);

  return Number.isFinite(price)
    ? `LKR ${price.toLocaleString('en-LK')}`
    : 'Not provided';
}

function statusLabel(status) {
  if (status === 'pending') return 'Pending Review';
  if (status === 'approved') return 'Approved';
  if (status === 'rejected') return 'Rejected';

  return 'Unknown Status';
}

function AdminDashboardPage() {
  const { user, role, loading: authLoading } = useAuth();

  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [filter, setFilter] = useState('pending');
  const [processingId, setProcessingId] = useState('');
  const processingRef = useRef(false);

  const [refreshKey, setRefreshKey] = useState(0);
  const [lightTheme, setLightTheme] = useState(false);

  const [eventStats, setEventStats] = useState(null);
  const [eventStatsError, setEventStatsError] = useState(false);

  const [salesStats, setSalesStats] = useState(null);
  const [salesStatsError, setSalesStatsError] = useState(false);

  // --------------------------------------------------
  // Event statistics
  // --------------------------------------------------
  useEffect(() => {
    if (authLoading || role !== 'admin' || !user?.id) {
      return;
    }

    let active = true;

    async function fetchEventStats() {
      setEventStatsError(false);

      const { data, error: statsError } = await supabase
        .from('events')
        .select('id, status');

      if (!active) return;

      if (statsError) {
        setEventStatsError(true);
        setEventStats(null);
        return;
      }

      const records = data || [];

      setEventStats({
        total: records.length,
        published: records.filter(
          (item) => item.status === 'published'
        ).length,
        drafts: records.filter(
          (item) => item.status === 'draft'
        ).length,
      });
    }

    fetchEventStats();

    return () => {
      active = false;
    };
  }, [authLoading, role, user?.id, refreshKey]);

  // --------------------------------------------------
  // Tickets Sold and Demo Revenue
  // --------------------------------------------------
  useEffect(() => {
    if (authLoading || role !== 'admin' || !user?.id) {
      return;
    }

    let active = true;

    async function fetchSalesStats() {
      setSalesStatsError(false);
      setSalesStats(null);

      try {
        const { data: authData, error: authError } =
          await supabase.auth.getSession();

        const token = authData?.session?.access_token;

        if (authError || !token) {
          throw new Error('Admin login required.');
        }

        const response = await apiRequest(
          '/tickets/admin/stats',
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!active) return;

        if (!response?.success || !response?.data) {
          throw new Error(
            'Unable to load sales statistics.'
          );
        }

        setSalesStats(response.data);
      } catch (err) {
        if (!active) return;

        console.error('Admin sales statistics:', err);

        setSalesStatsError(true);
        setSalesStats(null);
      }
    }

    fetchSalesStats();

    return () => {
      active = false;
    };
  }, [authLoading, role, user?.id, refreshKey]);

  // --------------------------------------------------
  // Load organizer proposals
  // --------------------------------------------------
  const loadProposals = useCallback(async () => {
    if (authLoading) return;

    if (!user?.id || role !== 'admin') {
      setProposals([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data, error: fetchError } = await supabase
        .from('organizer_inquiries')
        .select(`
          id,
          user_id,
          organizer_name,
          contact_email,
          contact_phone,
          event_title,
          category_slug,
          proposed_date,
          proposed_time,
          venue,
          message,
          expected_attendees,
          starting_price,
          banner_url,
          additional_notes,
          status,
          created_at,
          reviewed_at,
          linked_event_id
        `)
        .order('created_at', {
          ascending: false,
        });

      if (fetchError) throw fetchError;

      setProposals(data || []);
    } catch (err) {
      setError(
        err?.message || 'Could not load event proposals.'
      );

      setProposals([]);
    } finally {
      setLoading(false);
    }
  }, [user?.id, role, authLoading]);

  useEffect(() => {
    loadProposals();
  }, [loadProposals, refreshKey]);

  // --------------------------------------------------
  // Proposal statistics
  // --------------------------------------------------
  const pendingCount = proposals.filter(
    (item) => item.status === 'pending'
  ).length;

  const approvedCount = proposals.filter(
    (item) => item.status === 'approved'
  ).length;

  const rejectedCount = proposals.filter(
    (item) => item.status === 'rejected'
  ).length;

  const filteredProposals =
    filter === 'all'
      ? proposals
      : proposals.filter(
          (item) => item.status === filter
        );

  // --------------------------------------------------
  // Approve / Reject organizer proposals
  // --------------------------------------------------
  async function handleReview(proposal, decision) {
    if (
      processingRef.current ||
      processingId ||
      role !== 'admin' ||
      !user?.id
    ) {
      return;
    }

    if (proposal.status !== 'pending') {
      setError('This proposal is no longer pending.');
      return;
    }

    if (!['approved', 'rejected'].includes(decision)) {
      return;
    }

    const isApproving = decision === 'approved';

    const confirmed = window.confirm(
      isApproving
        ? `Approve "${proposal.event_title}"?\n\nA Draft Event and provisional General ticket tier will be created automatically.\n\nPlease review the event before publishing.`
        : `Are you sure you want to reject "${proposal.event_title}"?`
    );

    if (!confirmed) return;

    processingRef.current = true;
    setProcessingId(proposal.id);
    setError('');
    setMessage('');

    try {
      let updatedProposal;

      if (isApproving) {
        // Secure Supabase RPC:
        // - Locks and validates the pending proposal
        // - Creates an Event with Draft status
        // - Creates provisional General tickets
        // - Approves the proposal
        // - Saves linked_event_id
        //
        // All database changes are one transaction.

        const {
          data: createdEventId,
          error: approvalError,
        } = await supabase.rpc(
          'admin_approve_organizer_proposal',
          {
            p_proposal_id: proposal.id,
          }
        );

        if (approvalError) {
          throw approvalError;
        }

        if (!createdEventId) {
          throw new Error(
            'Approval did not return a valid Event ID. Please refresh before retrying.'
          );
        }

        updatedProposal = {
          ...proposal,
          status: 'approved',
          linked_event_id: createdEventId,
          reviewed_at: new Date().toISOString(),
        };

        setMessage(
          `"${proposal.event_title}" approved successfully! A Draft Event was created. Open Manage Events to review the details before publishing.`
        );
      } else {
        // Existing Reject workflow is preserved.

        const {
          data,
          error: rejectError,
        } = await supabase
          .from('organizer_inquiries')
          .update({
            status: 'rejected',
            reviewed_by: user.id,
            reviewed_at: new Date().toISOString(),
          })
          .eq('id', proposal.id)
          .eq('status', 'pending')
          .select(
            'id, status, reviewed_at, linked_event_id'
          )
          .maybeSingle();

        if (rejectError) {
          throw rejectError;
        }

        if (!data) {
          throw new Error(
            'This proposal could not be updated. It may have already been reviewed.'
          );
        }

        updatedProposal = {
          ...proposal,
          ...data,
        };

        setMessage(
          `"${proposal.event_title}" rejected successfully.`
        );
      }

      // Update the current proposal list immediately.
      setProposals((previous) =>
        previous.map((item) =>
          item.id === proposal.id
            ? updatedProposal
            : item
        )
      );

      // Refresh proposal counts and event statistics.
      setRefreshKey((previous) => previous + 1);
    } catch (err) {
      console.error('Admin review failed:', {
        code: err?.code,
        message: err?.message,
        details: err?.details,
        hint: err?.hint,
      });

      setError(
        err?.message ||
          'Could not update proposal status.'
      );
    } finally {
      processingRef.current = false;
      setProcessingId('');
    }
  }

  // --------------------------------------------------
  // Page UI
  // --------------------------------------------------
  return (
    <section
      className={`admin-page ${
        lightTheme ? 'admin-light-mode' : ''
      }`}
    >
      <header className="admin-page-header">
        <p className="admin-page-label">
          VIBEPASS ADMIN PORTAL
        </p>

        <h1>Admin Dashboard</h1>

        <p>
          Review organizer proposals and manage
          the VibePass platform.
        </p>

        <div className="admin-header-actions">
          <button
            type="button"
            className="admin-theme-toggle"
            aria-pressed={lightTheme}
            onClick={() =>
              setLightTheme((value) => !value)
            }
          >
            {lightTheme
              ? 'Dark Theme 🌙'
              : 'Light Theme ☀️'}
          </button>

          <Link
            to="/admin/events"
            className="admin-manage-event-button"
          >
            Manage Events
          </Link>

          <Link
            to="/admin/events/new"
            className="admin-create-event-button"
          >
            <span aria-hidden="true">＋</span>
            Create Event
          </Link>
        </div>
      </header>

      {/* Platform statistics */}
      <section
        className="admin-highlight-stats"
        aria-label="Platform statistics"
      >
        <div className="admin-highlight-card">
          <div className="admin-highlight-heading">
            <span
              className="admin-highlight-icon events-icon"
              aria-hidden="true"
            >
              📅
            </span>

            <span>Total Events</span>
          </div>

          <strong>
            {eventStatsError
              ? '—'
              : (eventStats?.total ?? '...')}
          </strong>

          <small>All event records</small>
        </div>

        <div className="admin-highlight-card">
          <div className="admin-highlight-heading">
            <span
              className="admin-highlight-icon published-icon"
              aria-hidden="true"
            >
              ✓
            </span>

            <span>Published Events</span>
          </div>

          <strong>
            {eventStatsError
              ? '—'
              : (eventStats?.published ?? '...')}
          </strong>

          <small>Visible to the public</small>
        </div>

        <div className="admin-highlight-card">
          <div className="admin-highlight-heading">
            <span
              className="admin-highlight-icon tickets-icon"
              aria-hidden="true"
            >
              🎟
            </span>

            <span>Tickets Sold</span>
          </div>

          <strong>
            {salesStatsError
              ? '—'
              : (salesStats?.ticketsSold ?? '...')}
          </strong>

          <small>Successfully paid tickets</small>
        </div>

        <div className="admin-highlight-card">
          <div className="admin-highlight-heading">
            <span
              className="admin-highlight-icon revenue-icon"
              aria-hidden="true"
            >
              ₨
            </span>

            <span>Demo Revenue</span>
          </div>

          <strong>
            {salesStatsError
              ? '—'
              : salesStats
                ? `LKR ${Number(
                    salesStats.demoRevenue
                  ).toLocaleString('en-LK')}`
                : '...'}
          </strong>

          <small>Total successful demo payments</small>
        </div>
      </section>

      {/* Manual Ticket Check-in */}
      {role === 'admin' && (
        <AdminTicketCheckIn />
      )}

      {/* Platform overview */}
      <section className="admin-overview">
        <h2>Platform Overview</h2>

        <p>
          Proposal statistics and paid booking totals
          are loaded from the database.
        </p>

        <div className="admin-stats-grid">
          <div className="admin-stat-card">
            <span>Total Proposals</span>

            <strong>
              {loading
                ? '...'
                : error
                  ? '—'
                  : proposals.length}
            </strong>

            <small>Organizer submissions</small>
          </div>

          <div className="admin-stat-card">
            <span>Pending Proposals</span>

            <strong>
              {loading
                ? '...'
                : error
                  ? '—'
                  : pendingCount}
            </strong>

            <small>Awaiting review</small>
          </div>

          <div className="admin-stat-card">
            <span>Approved Proposals</span>

            <strong>
              {loading
                ? '...'
                : error
                  ? '—'
                  : approvedCount}
            </strong>

            <small>Not necessarily published</small>
          </div>

          <div className="admin-stat-card">
            <span>Rejected Proposals</span>

            <strong>
              {loading
                ? '...'
                : error
                  ? '—'
                  : rejectedCount}
            </strong>

            <small>Reviewed proposals</small>
          </div>
        </div>
      </section>

      {/* Organizer proposals */}
      <section className="admin-management">
        <div className="admin-section-heading">
          <div>
            <h2>Organizer Proposals</h2>

            <p>
              Review event details submitted by organizers.
            </p>
          </div>

          <button
            type="button"
            className="admin-refresh-button"
            disabled={
              loading || Boolean(processingId)
            }
            onClick={() => {
              setMessage('');
              setRefreshKey(
                (value) => value + 1
              );
            }}
          >
            Refresh
          </button>
        </div>

        <div className="admin-filter-bar">
          {[
            {
              value: 'pending',
              label: 'Pending',
            },
            {
              value: 'approved',
              label: 'Approved',
            },
            {
              value: 'rejected',
              label: 'Rejected',
            },
            {
              value: 'all',
              label: 'All Proposals',
            },
          ].map((item) => (
            <button
              key={item.value}
              type="button"
              className={
                filter === item.value
                  ? 'active'
                  : ''
              }
              onClick={() =>
                setFilter(item.value)
              }
            >
              {item.label}
            </button>
          ))}
        </div>

        {message && (
          <p
            className="admin-success-message"
            role="status"
          >
            {message}
          </p>
        )}

        {error && (
          <p
            className="admin-error-message"
            role="alert"
          >
            {error}
          </p>
        )}

        {loading ? (
          <div
            className="admin-empty-state"
            role="status"
          >
            Loading proposals...
          </div>
        ) : error ? null : filteredProposals.length === 0 ? (
          <div className="admin-empty-state">
            <h3>No Proposals Found</h3>

            <p>
              No proposals match the selected status.
            </p>
          </div>
        ) : (
          <div className="admin-proposal-list">
            {filteredProposals.map(
              (proposal) => (
                <article
                  className="admin-proposal-card"
                  key={proposal.id}
                >
                  <div className="admin-proposal-top">
                    <div>
                      <p className="admin-proposal-category">
                        {categoryNames[
                          proposal.category_slug
                        ] ||
                          proposal.category_slug ||
                          'Event Proposal'}
                      </p>

                      <h3>
                        {proposal.event_title}
                      </h3>
                    </div>

                    <span
                      className={`admin-proposal-status status-${proposal.status}`}
                    >
                      {statusLabel(
                        proposal.status
                      )}
                    </span>
                  </div>

                  <div className="admin-proposal-details">
                    <div>
                      <span>Organizer</span>

                      <strong>
                        {proposal.organizer_name}
                      </strong>
                    </div>

                    <div>
                      <span>Contact Email</span>

                      <strong>
                        {proposal.contact_email}
                      </strong>
                    </div>

                    <div>
                      <span>Contact Phone</span>

                      <strong>
                        {proposal.contact_phone ||
                          'Not provided'}
                      </strong>
                    </div>

                    <div>
                      <span>Event Date</span>

                      <strong>
                        {formatDate(
                          proposal.proposed_date
                        )}
                      </strong>
                    </div>

                    <div>
                      <span>Event Time</span>

                      <strong>
                        {proposal.proposed_time?.slice(
                          0,
                          5
                        ) || 'Not provided'}
                      </strong>
                    </div>

                    <div>
                      <span>Venue</span>

                      <strong>
                        {proposal.venue ||
                          'Not provided'}
                      </strong>
                    </div>

                    <div>
                      <span>
                        Expected Attendees
                      </span>

                      <strong>
                        {proposal.expected_attendees ??
                          'Not provided'}
                      </strong>
                    </div>

                    <div>
                      <span>Starting Price</span>

                      <strong>
                        {formatPrice(
                          proposal.starting_price
                        )}
                      </strong>
                    </div>

                    <div>
                      <span>Submitted On</span>

                      <strong>
                        {formatSubmitted(
                          proposal.created_at
                        )}
                      </strong>
                    </div>
                  </div>

                  {proposal.message && (
                    <div className="admin-proposal-text">
                      <h4>
                        Event Concept & Plan
                      </h4>

                      <p>{proposal.message}</p>
                    </div>
                  )}

                  {proposal.additional_notes && (
                    <div className="admin-proposal-text">
                      <h4>
                        Additional Notes
                      </h4>

                      <p>
                        {proposal.additional_notes}
                      </p>
                    </div>
                  )}

                  {proposal.banner_url && (
                    <div className="admin-proposal-text">
                      <h4>
                        Proposed Banner
                      </h4>

                      <a
                        href={
                          proposal.banner_url
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open Banner URL
                      </a>
                    </div>
                  )}

                  <p className="admin-proposal-reference">
                    Proposal Reference:{' '}
                    {proposal.id}
                  </p>

                  {/* Pending review actions */}
                  {proposal.status === 'pending' && (
                    <div className="admin-review-actions">
                      <button
                        type="button"
                        className="admin-approve-button"
                        disabled={
                          Boolean(processingId)
                        }
                        onClick={() =>
                          handleReview(
                            proposal,
                            'approved'
                          )
                        }
                      >
                        {processingId ===
                        proposal.id
                          ? 'Processing...'
                          : 'Approve Proposal'}
                      </button>

                      <button
                        type="button"
                        className="admin-reject-button"
                        disabled={
                          Boolean(processingId)
                        }
                        onClick={() =>
                          handleReview(
                            proposal,
                            'rejected'
                          )
                        }
                      >
                        {processingId ===
                        proposal.id
                          ? 'Processing...'
                          : 'Reject Proposal'}
                      </button>
                    </div>
                  )}

                  {/* Approved proposal */}
                  {proposal.status === 'approved' && (
                    <div className="admin-review-note">
                      <p>
                        {proposal.linked_event_id
                          ? 'Approved. Draft Event created. Review the event details and ticket configuration before publishing.'
                          : 'Approved. No linked event found. This may be an older approval.'}
                      </p>

                      {proposal.linked_event_id && (
                        <Link
                          to={`/admin/events/${proposal.linked_event_id}/edit`}
                          className="admin-manage-event-button"
                        >
                          Edit Draft Event
                        </Link>
                      )}
                    </div>
                  )}

                  {/* Rejected proposal */}
                  {proposal.status === 'rejected' && (
                    <p className="admin-review-note">
                      This proposal has been rejected.
                    </p>
                  )}
                </article>
              )
            )}
          </div>
        )}
      </section>

      {/* Other management tools */}
      <section className="admin-management">
        <h2>Other Management Tools</h2>

        <p>
          The following features require additional
          secure backend integration.
        </p>

        <div className="admin-management-grid">
          {adminSections.map(
            (section) => (
              <article
                className="admin-management-card"
                key={section.title}
              >
                <h3>
                  {section.title}
                </h3>

                <p>
                  {section.description}
                </p>

                <span className="admin-section-status">
                  Backend integration pending
                </span>
              </article>
            )
          )}
        </div>
      </section>

      {/* Admin Security */}
      <section className="admin-notice">
        <h2>Admin Security</h2>

        <p>
          Only authorized administrators should
          be able to review proposals. Event
          publishing and account role management
          require secure backend verification.
          Proposal approval creates a private
          Draft Event. Publishing requires a
          separate Admin action.
        </p>
      </section>
    </section>
  );
}

export default AdminDashboardPage;
