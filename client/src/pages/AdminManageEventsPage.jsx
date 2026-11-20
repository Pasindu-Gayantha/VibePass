
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabaseClient';

import './AdminManageEventsPage.css';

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

function formatMoney(value) {
  const price = Number(value);

  return Number.isFinite(price)
    ? `LKR ${price.toLocaleString('en-LK')}`
    : 'Price unavailable';
}

function AdminManageEventsPage() {
  const { user, role, loading: authLoading } = useAuth();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [processingId, setProcessingId] = useState('');
  const processingRef = useRef(false);

  const [refreshKey, setRefreshKey] = useState(0);

  // --------------------------------------------------
  // LOAD ALL EVENTS
  // --------------------------------------------------
  const loadEvents = useCallback(
    async (signal) => {
      if (authLoading) return;

      if (!user?.id || role !== 'admin') {
        setEvents([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');

      try {
        const { data, error: fetchError } = await supabase
          .from('events')
          .select(`
            id,
            title,
            description,
            venue,
            event_date,
            banner_url,
            status,
            is_featured,
            created_at,
            categories (
              name,
              slug
            ),
            ticket_tiers (
              id,
              tier_name,
              price,
              total_quantity,
              available_quantity
            )
          `)
          .order('created_at', {
            ascending: false,
          });

        if (signal.cancelled) return;

        if (fetchError) {
          throw fetchError;
        }

        setEvents(data || []);
      } catch (err) {
        if (signal.cancelled) return;

        console.error('Failed to load events:', {
          code: err?.code,
          message: err?.message,
        });

        setError(
          err?.message || 'Could not load events.'
        );

        setEvents([]);
      } finally {
        if (!signal.cancelled) {
          setLoading(false);
        }
      }
    },
    [user?.id, role, authLoading]
  );

  useEffect(() => {
    const signal = { cancelled: false };

    loadEvents(signal);

    return () => {
      signal.cancelled = true;
    };
  }, [loadEvents, refreshKey]);

  // --------------------------------------------------
  // EVENT COUNTS AND FILTERING
  // --------------------------------------------------
  const draftCount = events.filter(
    (item) => item.status === 'draft'
  ).length;

  const publishedCount = events.filter(
    (item) => item.status === 'published'
  ).length;

  const filteredEvents = events.filter((item) => {
    return filter === 'all' || item.status === filter;
  });

  // --------------------------------------------------
  // PUBLISH / UNPUBLISH EVENTS
  // --------------------------------------------------
  async function changeStatus(eventItem, newStatus) {
    if (
      processingRef.current ||
      processingId ||
      role !== 'admin' ||
      !user?.id
    ) {
      return;
    }

    const validChange =
      (eventItem.status === 'draft' &&
        newStatus === 'published') ||
      (eventItem.status === 'published' &&
        newStatus === 'draft');

    if (!validChange) return;

    const isPublishing = newStatus === 'published';

    const confirmed = window.confirm(
      isPublishing
        ? `Publish "${eventItem.title}"?\n\nThis event will become visible to the public.`
        : `Unpublish "${eventItem.title}"?\n\nThis event will be hidden from the public listings.`
    );

    if (!confirmed) return;

    processingRef.current = true;
    setProcessingId(eventItem.id);
    setError('');
    setMessage('');

    try {
      const { data, error: updateError } = await supabase
        .from('events')
        .update({
          status: newStatus,
        })
        .eq('id', eventItem.id)
        .eq('status', eventItem.status)
        .select('id, status')
        .maybeSingle();

      if (updateError) {
        throw updateError;
      }

      if (!data) {
        throw new Error(
          'Event status could not be updated. Refresh and try again.'
        );
      }

      setEvents((previous) =>
        previous.map((item) =>
          item.id === data.id
            ? {
                ...item,
                status: data.status,
              }
            : item
        )
      );

      setMessage(
        isPublishing
          ? `"${eventItem.title}" has been published.`
          : `"${eventItem.title}" has been unpublished and moved to Draft.`
      );
    } catch (err) {
      console.error('Event status update failed:', {
        code: err?.code,
        message: err?.message,
        details: err?.details,
      });

      setError(
        err?.message || 'Failed to update event status.'
      );
    } finally {
      processingRef.current = false;
      setProcessingId('');
    }
  }

  // --------------------------------------------------
  // DELETE DRAFT EVENT
  // --------------------------------------------------
  async function deleteDraft(eventItem) {
    if (
      processingRef.current ||
      processingId ||
      role !== 'admin' ||
      !user?.id
    ) {
      return;
    }

    // Delete is available only for Draft Events.
    if (eventItem.status !== 'draft') {
      setError('Only Draft Events can be deleted.');
      return;
    }

    const confirmed = window.confirm(
      `DELETE DRAFT EVENT?\n\n` +
        `Event: "${eventItem.title}"\n\n` +
        `This will permanently delete the Draft Event ` +
        `and its ticket tiers.\n\n` +
        `Events with booking records or issued tickets ` +
        `cannot be deleted.\n\n` +
        `If this Draft came from an Organizer Proposal, ` +
        `that proposal will return to Pending Review.\n\n` +
        `This action cannot be undone.\n\n` +
        `Are you sure you want to continue?`
    );

    if (!confirmed) return;

    processingRef.current = true;
    setProcessingId(eventItem.id);
    setError('');
    setMessage('');

    try {
      // Secure database function:
      //
      // 1. Verifies Admin role
      // 2. Verifies event is still a Draft
      // 3. Checks booking and issued ticket records
      // 4. Resets linked Organizer Proposal to Pending
      // 5. Deletes Draft Event and its ticket tiers
      //
      // The operations run in one database transaction.

      const {
        data: deletedEventId,
        error: deleteError,
      } = await supabase.rpc(
        'admin_delete_vibepass_draft',
        {
          p_event_id: eventItem.id,
        }
      );

      if (deleteError) {
        throw deleteError;
      }

      if (
        !deletedEventId ||
        deletedEventId !== eventItem.id
      ) {
        throw new Error(
          'Draft deletion could not be confirmed. Refresh before trying again.'
        );
      }

      // Remove the deleted event from the visible list.
      setEvents((previous) =>
        previous.filter(
          (item) => item.id !== deletedEventId
        )
      );

      setMessage(
        `"${eventItem.title}" Draft Event deleted successfully.`
      );
    } catch (err) {
      console.error('Draft deletion failed:', {
        code: err?.code,
        message: err?.message,
        details: err?.details,
        hint: err?.hint,
      });

      setError(
        err?.message ||
          'Could not delete this Draft Event.'
      );
    } finally {
      processingRef.current = false;
      setProcessingId('');
    }
  }

  // --------------------------------------------------
  // PAGE UI
  // --------------------------------------------------
  return (
    <section className="manage-events-page">
      <div className="manage-events-header">
        <Link
          to="/admin/dashboard"
          className="manage-events-back"
        >
          ← Back to Admin Dashboard
        </Link>

        <p className="manage-events-label">
          VIBEPASS ADMIN PORTAL
        </p>

        <div className="manage-events-heading-row">
          <div>
            <h1>Manage Events</h1>

            <p>
              Review your saved events and manage
              their publishing status.
            </p>
          </div>

          <Link
            to="/admin/events/new"
            className="manage-events-create"
          >
            + Create Event
          </Link>
        </div>
      </div>

      {/* EVENT OVERVIEW */}
      <div className="manage-events-overview">
        <div className="manage-events-stat">
          <span>Total Events</span>

          <strong>
            {loading || error ? '—' : events.length}
          </strong>
        </div>

        <div className="manage-events-stat">
          <span>Draft Events</span>

          <strong>
            {loading || error ? '—' : draftCount}
          </strong>
        </div>

        <div className="manage-events-stat">
          <span>Published Events</span>

          <strong>
            {loading || error ? '—' : publishedCount}
          </strong>
        </div>
      </div>

      {/* EVENT LISTINGS */}
      <div className="manage-events-content">
        <div className="manage-events-toolbar">
          <h2>Event Listings</h2>

          <button
            type="button"
            className="manage-events-refresh"
            disabled={
              loading || Boolean(processingId)
            }
            onClick={() => {
              setMessage('');
              setRefreshKey(
                (previous) => previous + 1
              );
            }}
          >
            Refresh
          </button>
        </div>

        {/* FILTER BUTTONS */}
        <div className="manage-events-filters">
          {[
            ['all', 'All Events'],
            ['draft', 'Drafts'],
            ['published', 'Published'],
            ['cancelled', 'Cancelled'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={
                filter === value ? 'active' : ''
              }
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <p
            className="manage-events-error"
            role="alert"
          >
            {error}
          </p>
        )}

        {/* SUCCESS MESSAGE */}
        {message && (
          <p
            className="manage-events-success"
            role="status"
          >
            {message}
          </p>
        )}

        {/* LOADING / EMPTY / EVENT CARDS */}
        {loading ? (
          <div
            className="manage-events-empty"
            role="status"
          >
            Loading events...
          </div>
        ) : error ? null : filteredEvents.length === 0 ? (
          <div className="manage-events-empty">
            <h3>No Events Found</h3>

            <p>
              No events match the selected filter.
            </p>
          </div>
        ) : (
          <div className="manage-events-list">
            {filteredEvents.map((eventItem) => {
              const tiers = [
                ...(eventItem.ticket_tiers || []),
              ].sort(
                (a, b) =>
                  Number(a.price) - Number(b.price)
              );

              const totalCapacity = tiers.reduce(
                (sum, tier) =>
                  sum +
                  Number(tier.total_quantity || 0),
                0
              );

              const availableTickets = tiers.reduce(
                (sum, tier) =>
                  sum +
                  Number(tier.available_quantity || 0),
                0
              );

              const isDraft =
                eventItem.status === 'draft';

              const isPublished =
                eventItem.status === 'published';

              const isProcessing =
                processingId === eventItem.id;

              return (
                <article
                  className="manage-event-card"
                  key={eventItem.id}
                >
                  {/* EVENT HEADING */}
                  <div className="manage-event-top">
                    <div>
                      <p className="manage-event-category">
                        {eventItem.categories?.name ||
                          'Uncategorized'}
                      </p>

                      <h3>
                        {eventItem.title}
                      </h3>
                    </div>

                    <span
                      className={
                        `manage-event-status ${eventItem.status}`
                      }
                    >
                      {isDraft
                        ? 'Draft'
                        : isPublished
                          ? 'Published'
                          : 'Cancelled'}
                    </span>
                  </div>

                  {/* EVENT DETAILS */}
                  <div className="manage-event-body">
                    {eventItem.banner_url && (
                      <img
                        src={eventItem.banner_url}
                        alt={eventItem.title}
                        className="manage-event-banner"
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.style.display =
                            'none';
                        }}
                      />
                    )}

                    <div className="manage-event-information">
                      <div>
                        <span>Event Date</span>

                        <strong>
                          {formatDate(
                            eventItem.event_date
                          )}
                        </strong>
                      </div>

                      <div>
                        <span>Venue</span>

                        <strong>
                          {eventItem.venue ||
                            'Not provided'}
                        </strong>
                      </div>

                      <div>
                        <span>Total Capacity</span>

                        <strong>
                          {totalCapacity}
                        </strong>
                      </div>

                      <div>
                        <span>
                          Available Tickets
                        </span>

                        <strong>
                          {availableTickets}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* TICKET TYPES */}
                  <div className="manage-event-tiers">
                    <h4>Ticket Types</h4>

                    {tiers.length === 0 ? (
                      <p>No ticket tiers found.</p>
                    ) : (
                      <div className="manage-event-tier-list">
                        {tiers.map((tier) => (
                          <div
                            className="manage-event-tier"
                            key={tier.id}
                          >
                            <strong>
                              {tier.tier_name}
                            </strong>

                            <span>
                              {formatMoney(
                                tier.price
                              )}
                            </span>

                            <small>
                              {tier.available_quantity}
                              {' / '}
                              {tier.total_quantity}
                              {' '}
                              available
                            </small>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* EVENT REFERENCE */}
                  <p className="manage-event-reference">
                    Event Reference: {eventItem.id}
                  </p>

                  {/* EVENT ACTION BUTTONS */}
                  <div className="manage-event-actions">
                    {/* EDIT DRAFT */}
                    {isDraft && (
                      <Link
                        to={`/admin/events/${eventItem.id}/edit`}
                        className="manage-event-view"
                        aria-disabled={
                          Boolean(processingId)
                        }
                        onClick={(event) => {
                          if (processingRef.current) {
                            event.preventDefault();
                          }
                        }}
                      >
                        Edit Draft
                      </Link>
                    )}

                    {/* VIEW PUBLISHED EVENT */}
                    {isPublished && (
                      <Link
                        to={`/events/${eventItem.id}`}
                        className="manage-event-view"
                      >
                        View Public Event
                      </Link>
                    )}

                    {/* PUBLISH DRAFT */}
                    {isDraft && (
                      <button
                        type="button"
                        className="manage-event-publish"
                        disabled={
                          Boolean(processingId) ||
                          tiers.length === 0
                        }
                        onClick={() =>
                          changeStatus(
                            eventItem,
                            'published'
                          )
                        }
                      >
                        {isProcessing
                          ? 'Processing...'
                          : 'Publish Event'}
                      </button>
                    )}

                    {/* UNPUBLISH EVENT */}
                    {isPublished && (
                      <button
                        type="button"
                        className="manage-event-unpublish"
                        disabled={
                          Boolean(processingId)
                        }
                        onClick={() =>
                          changeStatus(
                            eventItem,
                            'draft'
                          )
                        }
                      >
                        {isProcessing
                          ? 'Processing...'
                          : 'Unpublish Event'}
                      </button>
                    )}

                    {/* DELETE DRAFT - DRAFT ONLY */}
                    {isDraft && (
                      <button
                        type="button"
                        className="manage-event-delete"
                        disabled={
                          Boolean(processingId)
                        }
                        onClick={() =>
                          deleteDraft(eventItem)
                        }
                        style={{
                          backgroundColor:
                            'transparent',
                          border:
                            '1px solid #ef4444',
                          color: '#f87171',
                          borderRadius: '8px',
                          padding: '10px 16px',
                          fontWeight: 600,
                          cursor: processingId
                            ? 'not-allowed'
                            : 'pointer',
                          opacity: processingId
                            ? 0.6
                            : 1,
                        }}
                      >
                        {isProcessing
                          ? 'Deleting...'
                          : 'Delete Draft'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default AdminManageEventsPage;
