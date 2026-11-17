
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabaseClient';

import './AdminCreateEventPage.css';

const initialForm = {
  title: '',
  category: '',
  description: '',
  eventDate: '',
  eventTime: '',
  venue: '',
  artistName: '',
  bannerUrl: '',
  generalPrice: '',
  generalQuantity: '',
  includeVip: false,
  vipPrice: '',
  vipQuantity: '',
  status: 'draft',
};

function AdminCreateEventPage() {
  const { user, role, loading: authLoading } = useAuth();

  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);

  const submittingRef = useRef(false);

  function handleChange(event) {
    const { name, value, type, checked } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }));

    setError('');
  }

  const generalPrice = Number(form.generalPrice) || 0;
  const generalQuantity = Number(form.generalQuantity) || 0;

  const vipPrice = form.includeVip
    ? Number(form.vipPrice) || 0
    : 0;

  const vipQuantity = form.includeVip
    ? Number(form.vipQuantity) || 0
    : 0;

  const totalCapacity = generalQuantity + vipQuantity;

  const lowestPrice =
    form.includeVip && form.vipPrice !== ''
      ? Math.min(generalPrice, vipPrice)
      : generalPrice;

  async function handleSubmit(event) {
    event.preventDefault();

    if (submittingRef.current || success) return;

    setError('');

    if (authLoading || !user?.id || role !== 'admin') {
      setError('Only Admin accounts can create events.');
      return;
    }

    const title = form.title.trim();
    const description = form.description.trim();
    const venue = form.venue.trim();
    const banner = form.bannerUrl.trim();

    const validCategories = [
      'live-concerts',
      'concerts',
      'edm-festivals',
      'acoustic-nights',
      'dj-nightlife',
    ];

    if (title.length < 5 || title.length > 150) {
      setError('Event title must contain 5-150 characters.');
      return;
    }

    if (
      description.length < 30 ||
      description.length > 3000
    ) {
      setError(
        'Event description must contain 30-3000 characters.'
      );
      return;
    }

    if (!validCategories.includes(form.category)) {
      setError('Please select a valid event category.');
      return;
    }

    if (venue.length < 5 || venue.length > 200) {
      setError('Venue must contain 5-200 characters.');
      return;
    }

    if (!form.eventDate || !form.eventTime) {
      setError('Please select the event date and time.');
      return;
    }

    if (!['draft', 'published'].includes(form.status)) {
      setError('Invalid event status.');
      return;
    }

    const dateTime = new Date(
      `${form.eventDate}T${form.eventTime}:00+05:30`
    );

    if (
      Number.isNaN(dateTime.getTime()) ||
      dateTime.getTime() <= Date.now()
    ) {
      setError('Please select a future event date and time.');
      return;
    }

    if (banner) {
      try {
        const url = new URL(banner);

        if (
          url.protocol !== 'https:' ||
          banner.length > 2000
        ) {
          throw new Error('Invalid banner URL');
        }
      } catch {
        setError('Please enter a valid HTTPS banner URL.');
        return;
      }
    }

    if (
      form.generalPrice.trim() === '' ||
      !Number.isFinite(generalPrice) ||
      generalPrice < 0 ||
      generalPrice > 10000000
    ) {
      setError('Enter a valid General ticket price.');
      return;
    }

    if (
      form.generalQuantity.trim() === '' ||
      !Number.isSafeInteger(generalQuantity) ||
      generalQuantity < 1 ||
      generalQuantity > 1000000
    ) {
      setError('Enter a valid General ticket quantity.');
      return;
    }

    if (
      form.includeVip &&
      (
        form.vipPrice.trim() === '' ||
        form.vipQuantity.trim() === '' ||
        !Number.isFinite(vipPrice) ||
        vipPrice < 0 ||
        vipPrice > 10000000 ||
        !Number.isSafeInteger(vipQuantity) ||
        vipQuantity < 1 ||
        vipQuantity > 1000000
      )
    ) {
      setError('Enter valid VIP ticket details.');
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);

    try {
      const { data, error: rpcError } = await supabase.rpc(
        'admin_create_vibepass_event',
        {
          p_title: title,
          p_description: description,
          p_category_slug: form.category,
          p_event_date: form.eventDate,
          p_event_time: form.eventTime,
          p_venue: venue,
          p_banner_url: banner || null,
          p_status: form.status,
          p_general_price: generalPrice,
          p_general_quantity: generalQuantity,
          p_vip_price: form.includeVip ? vipPrice : null,
          p_vip_quantity: form.includeVip
            ? vipQuantity
            : null,
        }
      );

      if (rpcError) {
        throw rpcError;
      }

      if (!data) {
        throw new Error(
          'Event creation could not be confirmed.'
        );
      }

      setSuccess({
        eventId: data,
        title,
        status: form.status,
      });

    } catch (err) {
      console.error('Admin event creation failed:', {
        code: err?.code,
        message: err?.message,
        details: err?.details,
        hint: err?.hint,
      });

      setError(
        err?.message ||
        'Could not save the event. Please try again.'
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  function handleCreateAnother() {
    if (submittingRef.current) return;

    setForm(initialForm);
    setSuccess(null);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <section className="admin-create-page">
      <div className="admin-create-header">
        <Link
          to="/admin/dashboard"
          className="admin-create-back"
        >
          ← Back to Admin Dashboard
        </Link>

        <p className="admin-create-label">
          VIBEPASS ADMIN PORTAL
        </p>

        <h1>Create New Event</h1>

        <p>
          Create event listings and configure ticket
          types for the VibePass platform.
        </p>
      </div>

      {success && (
        <div
          className="admin-create-success"
          role="status"
        >
          <h2>
            {success.status === 'published'
              ? 'Event Published Successfully!'
              : 'Event Draft Saved Successfully!'}
          </h2>

          <p>
            <strong>{success.title}</strong> has been saved
            with its ticket configuration.
          </p>

          <p>
            Event Reference: {success.eventId}
          </p>

          <div className="admin-create-success-actions">
            {success.status === 'published' && (
              <Link to={`/events/${success.eventId}`}>
                View Published Event →
              </Link>
            )}

            <button
              type="button"
              onClick={handleCreateAnother}
            >
              Create Another Event
            </button>
          </div>
        </div>
      )}

      <div className="admin-create-layout">
        <div className="admin-create-card">
          <h2>Event Information</h2>

          <form
            className="admin-create-form"
            onSubmit={handleSubmit}
          >
            <fieldset
              className="admin-create-fieldset"
              disabled={submitting || Boolean(success)}
            >
              <div className="admin-create-field">
                <label htmlFor="admin-event-title">
                  Event Title *
                </label>

                <input
                  id="admin-event-title"
                  name="title"
                  type="text"
                  value={form.title}
                  onChange={handleChange}
                  maxLength={150}
                  minLength={5}
                  placeholder="Enter event name"
                  required
                />
              </div>

              <div className="admin-create-field">
                <label htmlFor="admin-event-category">
                  Event Category *
                </label>

                <select
                  id="admin-event-category"
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  required
                >
                  <option value="">
                    Select a category
                  </option>

                  <option value="live-concerts">
                    Live Concerts
                  </option>

                  <option value="concerts">
                    Concerts
                  </option>

                  <option value="edm-festivals">
                    EDM Festivals
                  </option>

                  <option value="acoustic-nights">
                    Acoustic Nights
                  </option>

                  <option value="dj-nightlife">
                    DJ & Nightlife
                  </option>
                </select>
              </div>

              <div className="admin-create-field">
                <label htmlFor="admin-event-description">
                  Event Description *
                </label>

                <textarea
                  id="admin-event-description"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows={5}
                  minLength={30}
                  maxLength={3000}
                  placeholder="Describe the event, lineup and activities"
                  required
                />
              </div>

              <div className="admin-create-two-columns">
                <div className="admin-create-field">
                  <label htmlFor="admin-event-date">
                    Event Date *
                  </label>

                  <input
                    id="admin-event-date"
                    name="eventDate"
                    type="date"
                    value={form.eventDate}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="admin-create-field">
                  <label htmlFor="admin-event-time">
                    Event Time *
                  </label>

                  <input
                    id="admin-event-time"
                    name="eventTime"
                    type="time"
                    value={form.eventTime}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="admin-create-field">
                <label htmlFor="admin-event-venue">
                  Venue / Location *
                </label>

                <input
                  id="admin-event-venue"
                  name="venue"
                  type="text"
                  value={form.venue}
                  onChange={handleChange}
                  placeholder="e.g. Port City Colombo"
                  maxLength={200}
                  required
                />
              </div>

              <div className="admin-create-field">
                <label htmlFor="admin-event-artist">
                  Organizer / Artist Name (Optional)
                </label>

                <input
                  id="admin-event-artist"
                  name="artistName"
                  type="text"
                  value={form.artistName}
                  onChange={handleChange}
                  placeholder="Artist or organizer"
                  maxLength={150}
                />

                <small>
                  This optional field is not saved
                  until database support is added.
                </small>
              </div>

              <div className="admin-create-field">
                <label htmlFor="admin-event-banner">
                  Banner Image URL (Optional)
                </label>

                <input
                  id="admin-event-banner"
                  name="bannerUrl"
                  type="url"
                  value={form.bannerUrl}
                  onChange={handleChange}
                  placeholder="https://example.com/banner.jpg"
                  maxLength={2000}
                />

                <small>
                  Use a direct public HTTPS image URL.
                </small>
              </div>

              {form.bannerUrl
                .trim()
                .startsWith('https://') && (
                <div className="admin-create-banner-preview">
                  <img
                    key={form.bannerUrl}
                    src={form.bannerUrl.trim()}
                    alt="Event banner preview"
                    onError={(event) => {
                      event.currentTarget.style.display =
                        'none';
                    }}
                  />
                </div>
              )}

              <h2 className="admin-create-section-heading">
                Ticket Configuration
              </h2>

              <div className="admin-create-ticket-block">
                <h3>General Admission</h3>

                <div className="admin-create-two-columns">
                  <div className="admin-create-field">
                    <label htmlFor="admin-general-price">
                      Price (LKR) *
                    </label>

                    <input
                      id="admin-general-price"
                      name="generalPrice"
                      type="number"
                      min="0"
                      max="10000000"
                      step="0.01"
                      value={form.generalPrice}
                      onChange={handleChange}
                      placeholder="e.g. 3000"
                      required
                    />
                  </div>

                  <div className="admin-create-field">
                    <label htmlFor="admin-general-quantity">
                      Ticket Quantity *
                    </label>

                    <input
                      id="admin-general-quantity"
                      name="generalQuantity"
                      type="number"
                      min="1"
                      max="1000000"
                      step="1"
                      value={form.generalQuantity}
                      onChange={handleChange}
                      placeholder="e.g. 200"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="admin-create-ticket-block">
                <label className="admin-create-vip-toggle">
                  <input
                    name="includeVip"
                    type="checkbox"
                    checked={form.includeVip}
                    onChange={handleChange}
                  />

                  <span>Add VIP Tickets (Optional)</span>
                </label>

                {form.includeVip && (
                  <div className="admin-create-two-columns">
                    <div className="admin-create-field">
                      <label htmlFor="admin-vip-price">
                        VIP Price (LKR) *
                      </label>

                      <input
                        id="admin-vip-price"
                        name="vipPrice"
                        type="number"
                        min="0"
                        max="10000000"
                        step="0.01"
                        value={form.vipPrice}
                        onChange={handleChange}
                        required
                      />
                    </div>

                    <div className="admin-create-field">
                      <label htmlFor="admin-vip-quantity">
                        VIP Quantity *
                      </label>

                      <input
                        id="admin-vip-quantity"
                        name="vipQuantity"
                        type="number"
                        min="1"
                        max="1000000"
                        step="1"
                        value={form.vipQuantity}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  </div>
                )}
              </div>

              <h2 className="admin-create-section-heading">
                Publishing Options
              </h2>

              <div className="admin-create-field">
                <label htmlFor="admin-event-status">
                  Event Status
                </label>

                <select
                  id="admin-event-status"
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  <option value="draft">
                    Save as Draft
                  </option>

                  <option value="published">
                    Publish Event
                  </option>
                </select>
              </div>

              <div className="admin-create-notice">
                <strong>
                  {form.status === 'published'
                    ? 'Public Event Publishing'
                    : 'Save Private Draft'}
                </strong>

                <p>
                  {form.status === 'published'
                    ? 'This event will become visible on the public Events page after a successful save. Confirm all details before publishing.'
                    : 'This event will be saved as a draft. It will not appear on the public Events page.'}
                </p>
              </div>

              {error && (
                <p
                  className="admin-create-error"
                  role="alert"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="admin-create-submit"
                disabled={
                  submitting ||
                  authLoading ||
                  role !== 'admin' ||
                  Boolean(success)
                }
              >
                {submitting
                  ? 'Saving Event...'
                  : success
                    ? 'Event Saved'
                    : form.status === 'published'
                      ? 'Publish Event'
                      : 'Save Draft'}
              </button>
            </fieldset>
          </form>
        </div>

        <aside className="admin-create-summary">
          <h2>Event Preview</h2>

          <div className="admin-create-preview-title">
            <strong>
              {form.title.trim() || 'Your Event Title'}
            </strong>

            <span>
              {form.status === 'draft'
                ? 'Draft'
                : 'Ready to Publish'}
            </span>
          </div>

          <div className="admin-create-summary-row">
            <span>Venue</span>
            <strong>
              {form.venue || 'Not selected'}
            </strong>
          </div>

          <div className="admin-create-summary-row">
            <span>Event Date</span>
            <strong>
              {form.eventDate || 'Not selected'}
            </strong>
          </div>

          <div className="admin-create-summary-row">
            <span>General Tickets</span>
            <strong>{generalQuantity}</strong>
          </div>

          {form.includeVip && (
            <div className="admin-create-summary-row">
              <span>VIP Tickets</span>
              <strong>{vipQuantity}</strong>
            </div>
          )}

          <div className="admin-create-summary-row">
            <span>Total Capacity</span>
            <strong>
              {totalCapacity.toLocaleString('en-LK')}
            </strong>
          </div>

          <div className="admin-create-summary-row">
            <span>Starting Price</span>
            <strong>
              LKR {lowestPrice.toLocaleString('en-LK')}
            </strong>
          </div>

          <p className="admin-create-summary-note">
            Preview only. Event and ticket records
            are saved when the Admin submits this form.
          </p>
        </aside>
      </div>
    </section>
  );
}

export default AdminCreateEventPage;
