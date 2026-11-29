
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabaseClient';

import './OrganizerDashboardPage.css';

const categoryNames = {
  'live-concerts': 'Live Concerts',
  concerts: 'Concerts',
  'edm-festivals': 'EDM Festivals',
  'acoustic-nights': 'Acoustic Nights',
  'dj-nightlife': 'DJ & Nightlife',
};

function formatDate(date) {
  if (!date) return 'Not provided';

  const parts = date.split('-');

  if (parts.length !== 3) return date;

  const localDate = new Date(
    Number(parts[0]),
    Number(parts[1]) - 1,
    Number(parts[2])
  );

  if (Number.isNaN(localDate.getTime())) {
    return date;
  }

  return localDate.toLocaleDateString('en-LK', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatPrice(price) {
  if (
    price === null ||
    price === undefined ||
    price === ''
  ) {
    return 'Not provided';
  }

  const value = Number(price);

  if (!Number.isFinite(value)) {
    return 'Not provided';
  }

  return `LKR ${value.toLocaleString('en-LK')}`;
}

function getStatusDetails(status) {
  switch (status) {
    case 'approved':
      return {
        label: 'Approved',
        className: 'proposal-approved',
      };

    case 'rejected':
      return {
        label: 'Rejected',
        className: 'proposal-rejected',
      };

    case 'pending':
      return {
        label: 'Pending Review',
        className: 'proposal-pending',
      };

    default:
      return {
        label: 'Status Unavailable',
        className: 'proposal-unknown',
      };
  }
}

function OrganizerDashboardPage() {
  const { user, role, loading: authLoading } = useAuth();

  const [proposals, setProposals] = useState([]);
  const [eventStatuses, setEventStatuses] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadProposals() {
      if (authLoading) return;

      if (!user?.id || role !== 'organizer') {
        if (active) {
          setProposals([]);
          setEventStatuses({});
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setError('');

      try {
        // Load only proposals belonging to this organizer.
        const { data, error: fetchError } =
          await supabase
            .from('organizer_inquiries')
            .select(`
              id,
              event_title,
              organizer_name,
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
              linked_event_id
            `)
            .eq('user_id', user.id)
            .order('created_at', {
              ascending: false,
            });

        if (fetchError) {
          throw fetchError;
        }

        const records = data || [];

        // Collect linked event IDs for approved proposals.
        const linkedEventIds = [
          ...new Set(
            records
              .filter(
                (proposal) =>
                  proposal.status === 'approved' &&
                  proposal.linked_event_id
              )
              .map(
                (proposal) => proposal.linked_event_id
              )
          ),
        ];

        const statuses = {};

        // Look up the actual event publishing status.
        // RLS may hide private Draft events from organizers.
        // In that case, never assume the event is published.
        if (linkedEventIds.length > 0) {
          const {
            data: linkedEvents,
            error: eventError,
          } = await supabase
            .from('events')
            .select('id, status')
            .in('id', linkedEventIds);

          if (eventError) {
            console.warn(
              'Linked event statuses unavailable:',
              eventError.message
            );
          } else {
            for (const event of linkedEvents || []) {
              statuses[event.id] = event.status;
            }
          }
        }

        if (active) {
          setProposals(records);
          setEventStatuses(statuses);
        }
      } catch (err) {
        if (active) {
          setError(
            err?.message ||
              'Could not load your proposals.'
          );
          setProposals([]);
          setEventStatuses({});
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProposals();

    return () => {
      active = false;
    };
  }, [
    user?.id,
    role,
    authLoading,
    refreshKey,
  ]);

  return (
    <section className="proposals-page">
      {/* PAGE HEADER */}
      <div className="proposals-header">
        <div>
          <p className="proposals-label">
            ORGANIZER PORTAL
          </p>

          <h1>My Proposals</h1>

          <p>
            Manage your event proposals and track
            their approval status in one place.
          </p>
        </div>

        <Link
          to="/organizer-inquiry"
          className="proposals-new-button"
        >
          Create New Proposal
        </Link>
      </div>

      {/* REVIEW PROCESS */}
      <div className="proposals-info">
        <div className="proposals-info-title">
          <div
            className="proposals-info-icon"
            aria-hidden="true"
          >
            ◎
          </div>

          <div>
            <h2>Proposal Review Process</h2>

            <p>
              Your event proposals are reviewed by
              the VibePass Admin team before publishing.
            </p>
          </div>
        </div>

        <div className="proposal-status-list">
          <span className="proposal-pending">
            Pending Review
          </span>

          <span className="proposal-approved">
            Approved
          </span>

          <span className="proposal-rejected">
            Rejected
          </span>
        </div>

        <p className="proposals-status-note">
          Proposal approval and event publication
          are separate steps. An approved proposal
          may still be waiting for publication.
        </p>
      </div>

      {/* MY PROPOSALS HEADER */}
      <div className="proposals-list-heading">
        <div>
          <h2>Your Event Proposals</h2>

          <p>
            View your submitted event details,
            approval status and publishing progress.
          </p>
        </div>

        <button
          type="button"
          className="proposals-refresh-button"
          onClick={() =>
            setRefreshKey(
              (previous) => previous + 1
            )
          }
          disabled={loading}
        >
          {loading ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      {/* LOADING */}
      {loading && (
        <div
          className="proposals-feedback"
          role="status"
        >
          Loading your proposals...
        </div>
      )}

      {/* ERROR */}
      {!loading && error && (
        <div
          className="proposals-error"
          role="alert"
        >
          <strong>
            Could not load proposals
          </strong>

          <p>{error}</p>

          <button
            type="button"
            onClick={() =>
              setRefreshKey(
                (previous) => previous + 1
              )
            }
          >
            Try Again
          </button>
        </div>
      )}

      {/* EMPTY STATE */}
      {!loading &&
        !error &&
        proposals.length === 0 && (
          <div className="proposals-empty">
            <div
              className="proposals-empty-icon"
              aria-hidden="true"
            >
              📋
            </div>

            <h2>No Proposals Yet</h2>

            <p>
              You have not submitted any
              event proposals yet. Create
              your first proposal to get started.
            </p>

            <Link
              to="/organizer-inquiry"
              className="proposals-form-button"
            >
              Create Your First Proposal
            </Link>
          </div>
        )}

      {/* LIVE PROPOSAL CARDS */}
      {!loading &&
        !error &&
        proposals.length > 0 && (
          <>
            <p className="proposals-count">
              {proposals.length} proposal(s) found
            </p>

            <div className="proposals-grid">
              {proposals.map((proposal) => {
                const status = getStatusDetails(
                  proposal.status
                );

                const linkedEventId =
                  proposal.linked_event_id;

                const linkedStatus = linkedEventId
                  ? eventStatuses[linkedEventId]
                  : null;

                const isApproved =
                  proposal.status === 'approved';

                const isPublished =
                  isApproved &&
                  linkedStatus === 'published';

                const isDraft =
                  isApproved &&
                  linkedStatus === 'draft';

                return (
                  <article
                    className="proposal-record-card"
                    key={proposal.id}
                  >
                    <div className="proposal-record-top">
                      <div>
                        <p className="proposal-record-category">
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
                        className={`proposal-record-status ${status.className}`}
                      >
                        {status.label}
                      </span>
                    </div>

                    <div className="proposal-record-details">
                      <div>
                        <span>Organizer</span>

                        <strong>
                          {proposal.organizer_name}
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
                          {proposal.proposed_time
                            ? proposal.proposed_time.slice(
                                0,
                                5
                              )
                            : 'Not provided'}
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
                        <span>
                          Starting Ticket Price
                        </span>

                        <strong>
                          {formatPrice(
                            proposal.starting_price
                          )}
                        </strong>
                      </div>

                      <div>
                        <span>Submitted On</span>

                        <strong>
                          {proposal.created_at
                            ? new Date(
                                proposal.created_at
                              ).toLocaleDateString(
                                'en-LK',
                                {
                                  timeZone:
                                    'Asia/Colombo',
                                  dateStyle:
                                    'medium',
                                }
                              )
                            : 'Not available'}
                        </strong>
                      </div>
                    </div>

                    {/* EVENT CONCEPT */}
                    {proposal.message && (
                      <div className="proposal-record-concept">
                        <h4>
                          Event Concept & Plan
                        </h4>

                        <p>
                          {proposal.message}
                        </p>
                      </div>
                    )}

                    {/* ADDITIONAL NOTES */}
                    {proposal.additional_notes && (
                      <div className="proposal-record-concept">
                        <h4>
                          Additional Notes
                        </h4>

                        <p>
                          {proposal.additional_notes}
                        </p>
                      </div>
                    )}

                    {/* PROPOSAL FOOTER */}
                    <div className="proposal-record-footer">
                      <p>
                        Reference: {proposal.id}
                      </p>

                      {proposal.status ===
                        'pending' && (
                        <p className="proposal-awaiting">
                          Awaiting Admin review
                        </p>
                      )}

                      {proposal.status ===
                        'rejected' && (
                        <p className="proposal-awaiting">
                          Proposal rejected by Admin.
                        </p>
                      )}

                      {/* APPROVED + PUBLISHED */}
                      {isPublished && (
                        <>
                          <p className="proposal-awaiting">
                            Event Published!
                            Your event is now
                            available to the public.
                          </p>

                          <Link
                            to={`/events/${linkedEventId}`}
                            className="proposal-view-event"
                          >
                            View Published Event →
                          </Link>
                        </>
                      )}

                      {/* APPROVED + DRAFT */}
                      {isDraft && (
                        <p className="proposal-awaiting">
                          Draft Event Created.
                          The Admin team is reviewing
                          event details and ticket
                          configuration before
                          publishing.
                        </p>
                      )}

                      {/* APPROVED + LINKED,
                          BUT STATUS NOT VISIBLE */}
                      {isApproved &&
                        linkedEventId &&
                        !isPublished &&
                        !isDraft && (
                          <p className="proposal-awaiting">
                            Event linked successfully.
                            Publication status is
                            not currently available.
                            Please check again later.
                          </p>
                        )}

                      {/* OLD APPROVED PROPOSAL
                          WITHOUT LINKED EVENT */}
                      {isApproved &&
                        !linkedEventId && (
                          <p className="proposal-awaiting">
                            Approved.
                            Event publication pending.
                          </p>
                        )}
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
    </section>
  );
}

export default OrganizerDashboardPage;
