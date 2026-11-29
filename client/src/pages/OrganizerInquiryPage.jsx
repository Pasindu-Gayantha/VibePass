
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabaseClient';

import './OrganizerInquiryPage.css';

const initialForm = {
  organizerName: '',
  contactPhone: '',
  title: '',
  category: '',
  date: '',
  time: '',
  venue: '',
  concept: '',
  audience: '',
  startingPrice: '',
  bannerUrl: '',
  additionalNotes: '',
};

const allowedCategories = [
  'live-concerts',
  'edm-festivals',
  'acoustic-nights',
  'dj-nightlife',
];

function getTomorrow() {
  const date = new Date();
  date.setDate(date.getDate() + 1);

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function OrganizerInquiryPage() {
  const { user, profile, role } = useAuth();

  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successId, setSuccessId] = useState('');

  const submittingRef = useRef(false);
  const minDate = getTomorrow();

  // Fill account details automatically
  useEffect(() => {
    setForm((previous) => ({
      ...previous,
      organizerName:
        previous.organizerName ||
        profile?.full_name ||
        '',
      contactPhone:
        previous.contactPhone ||
        profile?.phone ||
        '',
    }));
  }, [profile?.full_name, profile?.phone]);

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (submittingRef.current || successId) {
      return;
    }

    setError('');

    // Check account
    if (!user?.id || !user?.email) {
      setError('Please log in before submitting.');
      return;
    }

    if (role !== 'organizer') {
      setError(
        'Only organizer accounts can submit proposals.'
      );
      return;
    }

    // Clean form values
    const name = form.organizerName.trim();
    const phone = form.contactPhone
      .trim()
      .replace(/[\s-]/g, '');

    const title = form.title.trim();
    const venue = form.venue.trim();
    const concept = form.concept.trim();
    const notes = form.additionalNotes.trim();
    const banner = form.bannerUrl.trim();

    const attendees = Number(form.audience);
    const price = Number(form.startingPrice);

    // Validate organizer
    if (name.length < 2 || name.length > 150) {
      setError(
        'Organizer name must contain 2-150 characters.'
      );
      return;
    }

    if (!/^(?:07\d{8}|\+947\d{8})$/.test(phone)) {
      setError(
        'Enter a valid phone number, e.g. 0771234567.'
      );
      return;
    }

    // Validate event
    if (title.length < 5 || title.length > 150) {
      setError(
        'Event title must contain 5-150 characters.'
      );
      return;
    }

    if (!allowedCategories.includes(form.category)) {
      setError('Please select a valid event category.');
      return;
    }

    if (!form.date || form.date < getTomorrow()) {
      setError('Select a future event date.');
      return;
    }

    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(form.time)) {
      setError('Please select a valid event time.');
      return;
    }

    if (venue.length < 5 || venue.length > 200) {
      setError(
        'Venue must contain 5-200 characters.'
      );
      return;
    }

    if (concept.length < 30 || concept.length > 3000) {
      setError(
        'Event concept must contain 30-3000 characters.'
      );
      return;
    }

    // Validate tickets
    if (
      form.audience.trim() === '' ||
      !Number.isSafeInteger(attendees) ||
      attendees < 1
    ) {
      setError('Enter a valid expected audience.');
      return;
    }

    if (
      form.startingPrice.trim() === '' ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      setError('Enter a valid starting ticket price.');
      return;
    }

    // Optional banner
    if (banner) {
      try {
        const url = new URL(banner);

        if (
          url.protocol !== 'https:' ||
          banner.length > 2000
        ) {
          throw new Error('Invalid URL');
        }
      } catch {
        setError('Use a valid HTTPS banner image URL.');
        return;
      }
    }

    if (notes.length > 2000) {
      setError('Additional notes are too long.');
      return;
    }

    // Prevent duplicate clicks
    submittingRef.current = true;
    setSubmitting(true);

    try {
      const payload = {
        user_id: user.id,
        organizer_name: name,
        contact_email: user.email,
        contact_phone: phone,
        event_title: title,
        category_slug: form.category,
        proposed_date: form.date,
        proposed_time: form.time,
        venue: venue,
        message: concept,
        expected_attendees: attendees,
        starting_price: price,
        banner_url: banner || null,
        additional_notes: notes || null,
        status: 'pending',
      };

      const { data, error: insertError } = await supabase
        .from('organizer_inquiries')
        .insert(payload)
        .select('id, status')
        .single();

      if (insertError) {
        throw insertError;
      }

      if (!data?.id || data.status !== 'pending') {
        throw new Error(
          'Proposal could not be confirmed.'
        );
      }

      // Success
      setSuccessId(data.id);

      setForm({
        ...initialForm,
        organizerName: name,
        contactPhone: phone,
      });

    } catch (err) {
      console.error('Proposal submission failed:', {
        code: err?.code,
        message: err?.message,
        details: err?.details,
        hint: err?.hint,
      });

      setError(
        err?.message ||
        'Could not submit proposal. Please try again.'
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <section className="organizer-inquiry-page">

      {/* PAGE HEADER */}
      <div className="organizer-inquiry-header">
        <p className="organizer-inquiry-label">
          ORGANIZER PORTAL
        </p>

        <h1>Host Your Event</h1>

        <p>
          Partner with VibePass to organize your event
          and reach a wider audience.
        </p>

        <Link
          to="/organizer/dashboard"
          className="organizer-back-link"
        >
          ← Back to My Proposals
        </Link>
      </div>

      <div className="form-container">
        <div className="host-form-card">

          {/* FORM HEADING */}
          <div className="host-card-heading">
            <div
              className="host-card-icon"
              aria-hidden="true"
            >
              📄
            </div>

            <div>
              <h2>Submit an Event Proposal</h2>

              <p className="host-form-description">
                Share your event details with the
                VibePass team for Admin review.
              </p>
            </div>
          </div>

          {/* SUCCESS MESSAGE */}
          {successId && (
            <div className="host-success" role="status">
              <strong>Proposal Submitted Successfully!</strong>

              <p>
                Your proposal has been saved and is
                now Pending Review.
              </p>

              <p>
                An Admin must approve it before
                the event can be published.
              </p>

              <small>
                Proposal Reference: {successId}
              </small>

              <Link to="/organizer/dashboard">
                View My Proposals →
              </Link>
            </div>
          )}

          {/* PROPOSAL FORM */}
          <form
            className="host-form"
            onSubmit={handleSubmit}
          >

            {/* ORGANIZER DETAILS */}
            <div className="host-form-section-title">
              Organizer Information
            </div>

            <div className="form-group">
              <label htmlFor="organizer-name">
                Organizer / Organization Name
                <span> *</span>
              </label>

              <input
                id="organizer-name"
                name="organizerName"
                type="text"
                value={form.organizerName}
                onChange={handleChange}
                placeholder="Your name or production company"
                minLength={2}
                maxLength={150}
                disabled={Boolean(successId)}
                required
              />
            </div>

            <div className="host-form-row">
              <div className="form-group">
                <label htmlFor="organizer-email">
                  Account Email
                </label>

                <input
                  id="organizer-email"
                  type="email"
                  value={user?.email || ''}
                  readOnly
                />

                <small>
                  Linked to your VibePass account.
                </small>
              </div>

              <div className="form-group">
                <label htmlFor="organizer-phone">
                  Contact Phone
                  <span> *</span>
                </label>

                <input
                  id="organizer-phone"
                  name="contactPhone"
                  type="tel"
                  value={form.contactPhone}
                  onChange={handleChange}
                  placeholder="0771234567"
                  pattern="(07[0-9]{8}|\+947[0-9]{8})"
                  title="Use 0771234567 or +94771234567"
                  disabled={Boolean(successId)}
                  required
                />
              </div>
            </div>

            {/* EVENT INFORMATION */}
            <div className="host-form-section-title">
              Event Information
            </div>

            <div className="form-group">
              <label htmlFor="event-title">
                Event Title
                <span> *</span>
              </label>

              <input
                id="event-title"
                name="title"
                type="text"
                value={form.title}
                onChange={handleChange}
                placeholder="Enter your event title"
                minLength={5}
                maxLength={150}
                disabled={Boolean(successId)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="event-category">
                Event Category
                <span> *</span>
              </label>

              <select
                id="event-category"
                name="category"
                value={form.category}
                onChange={handleChange}
                disabled={Boolean(successId)}
                required
              >
                <option value="">
                  Select Event Category
                </option>

                <option value="live-concerts">
                  Live Concerts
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

            <div className="host-form-row">
              <div className="form-group">
                <label htmlFor="event-date">
                  Event Date
                  <span> *</span>
                </label>

                <input
                  id="event-date"
                  name="date"
                  type="date"
                  min={minDate}
                  value={form.date}
                  onChange={handleChange}
                  disabled={Boolean(successId)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="event-time">
                  Event Time
                  <span> *</span>
                </label>

                <input
                  id="event-time"
                  name="time"
                  type="time"
                  value={form.time}
                  onChange={handleChange}
                  disabled={Boolean(successId)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="event-venue">
                Venue / Location
                <span> *</span>
              </label>

              <input
                id="event-venue"
                name="venue"
                type="text"
                value={form.venue}
                onChange={handleChange}
                placeholder="e.g. Galle Face Green, Colombo"
                minLength={5}
                maxLength={200}
                disabled={Boolean(successId)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="event-concept">
                Event Concept & Plan
                <span> *</span>
              </label>

              <textarea
                id="event-concept"
                name="concept"
                value={form.concept}
                onChange={handleChange}
                placeholder="Describe the event concept, music genre, planned lineup and activities..."
                minLength={30}
                maxLength={3000}
                rows={6}
                disabled={Boolean(successId)}
                required
              />

              <small>
                Provide at least 30 characters.
              </small>
            </div>

            {/* TICKETS */}
            <div className="host-form-section-title">
              Tickets & Audience
            </div>

            <div className="host-form-row">
              <div className="form-group">
                <label htmlFor="expected-audience">
                  Expected Attendees
                  <span> *</span>
                </label>

                <input
                  id="expected-audience"
                  name="audience"
                  type="number"
                  min="1"
                  step="1"
                  value={form.audience}
                  onChange={handleChange}
                  placeholder="e.g. 500"
                  disabled={Boolean(successId)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="starting-price">
                  Starting Ticket Price (LKR)
                  <span> *</span>
                </label>

                <input
                  id="starting-price"
                  name="startingPrice"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.startingPrice}
                  onChange={handleChange}
                  placeholder="e.g. 2500"
                  disabled={Boolean(successId)}
                  required
                />
              </div>
            </div>

            {/* ADDITIONAL INFORMATION */}
            <div className="host-form-section-title">
              Additional Information
            </div>

            <div className="form-group">
              <label htmlFor="event-banner">
                Event Banner Image URL
                <span className="host-optional">
                  (Optional)
                </span>
              </label>

              <input
                id="event-banner"
                name="bannerUrl"
                type="url"
                value={form.bannerUrl}
                onChange={handleChange}
                placeholder="https://example.com/banner.jpg"
                maxLength={2000}
                disabled={Boolean(successId)}
              />

              <small>
                Use a direct HTTPS image URL.
                Admin will review the banner.
              </small>
            </div>

            {form.bannerUrl
              .trim()
              .startsWith('https://') && (
              <div className="host-banner-preview">
                <p>Banner Preview</p>

                <img
                  key={form.bannerUrl}
                  src={form.bannerUrl.trim()}
                  alt="Proposed event banner"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
            )}

            <div className="form-group">
              <label htmlFor="additional-notes">
                Additional Notes
                <span className="host-optional">
                  (Optional)
                </span>
              </label>

              <textarea
                id="additional-notes"
                name="additionalNotes"
                value={form.additionalNotes}
                onChange={handleChange}
                placeholder="Special requirements, sponsors or ticket tier ideas..."
                maxLength={2000}
                rows={4}
                disabled={Boolean(successId)}
              />
            </div>

            {/* REVIEW NOTICE */}
            <div className="host-form-notice">
              <strong>Admin Approval Required</strong>

              <p>
                Your proposal will be saved as
                Pending Review. Admin approval is
                required before the event is published.
              </p>
            </div>

            {/* ERROR MESSAGE */}
            {error && (
              <p
                className="host-submit-error"
                role="alert"
              >
                {error}
              </p>
            )}

            {/* SUBMIT BUTTON */}
            <button
              type="submit"
              className="host-submit-button"
              disabled={
                submitting ||
                role !== 'organizer' ||
                Boolean(successId)
              }
            >
              {submitting
                ? 'Submitting Proposal...'
                : successId
                  ? 'Proposal Submitted'
                  : 'Submit Proposal'}
            </button>

          </form>
        </div>
      </div>
    </section>
  );
}

export default OrganizerInquiryPage;
