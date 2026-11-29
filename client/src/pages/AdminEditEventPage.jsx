
import { useEffect, useRef, useState } from 'react';
import {
  Link,
  useNavigate,
  useParams,
} from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabaseClient';
import './AdminEditEventPage.css';

const blank = {
  title: '',
  description: '',
  category: '',
  eventDate: '',
  eventTime: '',
  venue: '',
  bannerUrl: '',
  generalPrice: '',
  generalQuantity: '',
  includeVip: false,
  vipPrice: '',
  vipQuantity: '',
};

const validCategories = [
  'live-concerts',
  'concerts',
  'edm-festivals',
  'acoustic-nights',
  'dj-nightlife',
];

function localDateTime(value) {
  if (!value) {
    return { date: '', time: '' };
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return { date: '', time: '' };
  }

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Colombo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const get = (key) =>
    parts.find((part) => part.type === key)?.value ?? '';

  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    time: `${get('hour')}:${get('minute')}`,
  };
}

function AdminEditEventPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();

  const {
    user,
    role,
    loading: authLoading,
  } = useAuth();

  const [form, setForm] = useState(blank);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const savingRef = useRef(false);

  useEffect(() => {
    if (authLoading) return;

    let alive = true;

    async function load() {
      setLoading(true);
      setLoadError('');
      setError('');
      setSuccess(false);

      if (!user?.id || role !== 'admin') {
        if (alive) {
          setLoadError('Admin access required.');
          setLoading(false);
        }
        return;
      }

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
            categories (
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
          .eq('id', eventId)
          .maybeSingle();

        if (!alive) return;

        if (fetchError) {
          throw fetchError;
        }

        if (!data) {
          throw new Error('Event not found.');
        }

        if (data.status !== 'draft') {
          throw new Error(
            'Only draft events can be edited.'
          );
        }

        const tiers = data.ticket_tiers || [];

        const inventoryChanged = tiers.some(
          (tier) =>
            Number(tier.available_quantity) !==
            Number(tier.total_quantity)
        );

        const unknownTier = tiers.some(
          (tier) =>
            !['General', 'VIP'].includes(tier.tier_name)
        );

        if (inventoryChanged || unknownTier) {
          throw new Error(
            'This event has changed inventory or custom ticket tiers. Editing is blocked.'
          );
        }

        const generalTiers = tiers.filter(
          (tier) => tier.tier_name === 'General'
        );

        const vipTiers = tiers.filter(
          (tier) => tier.tier_name === 'VIP'
        );

        if (
          generalTiers.length !== 1 ||
          vipTiers.length > 1
        ) {
          throw new Error(
            'Ticket configuration is incompatible with this editor.'
          );
        }

        const general = generalTiers[0];
        const vip = vipTiers[0];

        const dateTime = localDateTime(data.event_date);

        setForm({
          title: data.title || '',
          description: data.description || '',
          category: data.categories?.slug || '',
          eventDate: dateTime.date,
          eventTime: dateTime.time,
          venue: data.venue || '',
          bannerUrl: data.banner_url || '',
          generalPrice: String(general.price),
          generalQuantity: String(general.total_quantity),
          includeVip: Boolean(vip),
          vipPrice: vip ? String(vip.price) : '',
          vipQuantity: vip
            ? String(vip.total_quantity)
            : '',
        });
      } catch (err) {
        if (alive) {
          setLoadError(
            err?.message || 'Could not load draft event.'
          );
        }
      } finally {
        if (alive) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      alive = false;
    };
  }, [eventId, authLoading, role, user?.id]);

  function change(event) {
    const { name, value, type, checked } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }));

    setError('');
  }

  async function submit(event) {
    event.preventDefault();

    if (
      savingRef.current ||
      success ||
      authLoading ||
      !user?.id ||
      role !== 'admin'
    ) {
      return;
    }

    setError('');

    const title = form.title.trim();
    const description = form.description.trim();
    const venue = form.venue.trim();
    const bannerUrl = form.bannerUrl.trim();

    const generalPrice = Number(form.generalPrice);
    const generalQuantity = Number(form.generalQuantity);

    const vipPrice = Number(form.vipPrice);
    const vipQuantity = Number(form.vipQuantity);

    // Event title validation
    if (title.length < 5 || title.length > 150) {
      setError(
        'Event title must contain 5 to 150 characters.'
      );
      return;
    }

    // Event description validation
    if (
      description.length < 30 ||
      description.length > 3000
    ) {
      setError(
        'Event description must contain 30 to 3000 characters.'
      );
      return;
    }

    // Category validation
    if (!validCategories.includes(form.category)) {
      setError('Please select a valid event category.');
      return;
    }

    // Event date and time validation
    if (!form.eventDate || !form.eventTime) {
      setError('Please select the event date and time.');
      return;
    }

    const eventDateTime = new Date(
      `${form.eventDate}T${form.eventTime}:00+05:30`
    );

    if (
      Number.isNaN(eventDateTime.getTime()) ||
      eventDateTime.getTime() <= Date.now()
    ) {
      setError(
        'Please select a valid future event date and time.'
      );
      return;
    }

    // Venue validation
    if (venue.length < 5 || venue.length > 200) {
      setError(
        'Venue must contain 5 to 200 characters.'
      );
      return;
    }

    // Optional banner URL validation
    if (bannerUrl) {
      try {
        const url = new URL(bannerUrl);

        if (
          url.protocol !== 'https:' ||
          bannerUrl.length > 2000
        ) {
          throw new Error('Invalid URL');
        }
      } catch {
        setError(
          'Please enter a valid HTTPS banner image URL.'
        );
        return;
      }
    }

    // General ticket price validation
    if (
      form.generalPrice.trim() === '' ||
      !Number.isFinite(generalPrice) ||
      generalPrice < 0 ||
      generalPrice > 10000000
    ) {
      setError(
        'Please enter a valid General ticket price.'
      );
      return;
    }

    // General ticket quantity validation
    if (
      form.generalQuantity.trim() === '' ||
      !Number.isSafeInteger(generalQuantity) ||
      generalQuantity < 1 ||
      generalQuantity > 1000000
    ) {
      setError(
        'General ticket quantity must be between 1 and 1,000,000.'
      );
      return;
    }

    // Optional VIP ticket validation
    if (form.includeVip) {
      if (
        form.vipPrice.trim() === '' ||
        !Number.isFinite(vipPrice) ||
        vipPrice < 0 ||
        vipPrice > 10000000
      ) {
        setError(
          'Please enter a valid VIP ticket price.'
        );
        return;
      }

      if (
        form.vipQuantity.trim() === '' ||
        !Number.isSafeInteger(vipQuantity) ||
        vipQuantity < 1 ||
        vipQuantity > 1000000
      ) {
        setError(
          'VIP ticket quantity must be between 1 and 1,000,000.'
        );
        return;
      }
    }

    savingRef.current = true;
    setSaving(true);

    try {
      const { error: rpcError } = await supabase.rpc(
        'admin_edit_vibepass_draft',
        {
          p_event_id: eventId,
          p_title: title,
          p_description: description,
          p_category_slug: form.category,
          p_event_date: form.eventDate,
          p_event_time: form.eventTime,
          p_venue: venue,
          p_banner_url: bannerUrl || null,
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

      setSuccess(true);
    } catch (err) {
      console.error('Draft update failed:', {
        code: err?.code,
        message: err?.message,
        details: err?.details,
      });

      setError(
        err?.message || 'Failed to save draft changes.'
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <section className="admin-edit-page">
        <p role="status">Loading draft event...</p>
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="admin-edit-page">
        <h1>Draft Unavailable</h1>
        <p role="alert">{loadError}</p>
        <Link to="/admin/events">
          Back to Manage Events
        </Link>
      </section>
    );
  }

  return (
    <section className="admin-edit-page">
      <Link
        to="/admin/events"
        className="admin-edit-back"
      >
        ← Back to Manage Events
      </Link>

      <p className="admin-edit-kicker">
        VIBEPASS ADMIN PORTAL
      </p>

      <h1>Edit Draft Event</h1>

      <p>
        Update the event details before publishing.
        Changes will stay private until you publish.
      </p>

      {success ? (
        <div
          className="admin-edit-success"
          role="status"
        >
          <h2>Draft Updated Successfully!</h2>

          <p>
            Changes are saved in the database.
            Your event is still a Draft.
          </p>

          <button
            type="button"
            onClick={() => navigate('/admin/events')}
          >
            Back to Manage Events
          </button>
        </div>
      ) : (
        <form
          onSubmit={submit}
          className="admin-edit-form"
        >
          <label>
            Event Title *
            <input
              name="title"
              type="text"
              required
              minLength={5}
              maxLength={150}
              value={form.title}
              onChange={change}
            />
          </label>

          <label>
            Category *
            <select
              name="category"
              required
              value={form.category}
              onChange={change}
            >
              <option value="">
                Select category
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
          </label>

          <label>
            Description *
            <textarea
              name="description"
              required
              minLength={30}
              maxLength={3000}
              rows={5}
              value={form.description}
              onChange={change}
            />

            <small>
              Minimum 30 characters.
              Current: {form.description.trim().length}
            </small>
          </label>

          <div className="admin-edit-grid">
            <label>
              Date *
              <input
                type="date"
                required
                name="eventDate"
                value={form.eventDate}
                onChange={change}
              />
            </label>

            <label>
              Time (Sri Lanka) *
              <input
                type="time"
                required
                name="eventTime"
                value={form.eventTime}
                onChange={change}
              />
            </label>
          </div>

          <label>
            Venue *
            <input
              name="venue"
              type="text"
              required
              minLength={5}
              maxLength={200}
              value={form.venue}
              onChange={change}
            />
          </label>

          <label>
            Banner Image URL (optional)
            <input
              type="url"
              name="bannerUrl"
              maxLength={2000}
              placeholder="https://example.com/banner.jpg"
              value={form.bannerUrl}
              onChange={change}
            />
          </label>

          <h2>General Tickets</h2>

          <div className="admin-edit-grid">
            <label>
              Price (LKR) *
              <input
                type="number"
                name="generalPrice"
                min="0"
                max="10000000"
                step="0.01"
                required
                value={form.generalPrice}
                onChange={change}
              />
            </label>

            <label>
              Quantity *
              <input
                type="number"
                name="generalQuantity"
                min="1"
                max="1000000"
                step="1"
                required
                value={form.generalQuantity}
                onChange={change}
              />
            </label>
          </div>

          <label className="admin-edit-check">
            <input
              type="checkbox"
              name="includeVip"
              checked={form.includeVip}
              onChange={change}
            />
            Include VIP Tickets
          </label>

          {form.includeVip && (
            <div className="admin-edit-grid">
              <label>
                VIP Price (LKR) *
                <input
                  type="number"
                  name="vipPrice"
                  min="0"
                  max="10000000"
                  step="0.01"
                  required
                  value={form.vipPrice}
                  onChange={change}
                />
              </label>

              <label>
                VIP Quantity *
                <input
                  type="number"
                  name="vipQuantity"
                  min="1"
                  max="1000000"
                  step="1"
                  required
                  value={form.vipQuantity}
                  onChange={change}
                />
              </label>
            </div>
          )}

          <p className="admin-edit-note">
            Only unsold Draft events can be edited here.
            Publishing happens separately in Manage Events.
          </p>

          {error && (
            <p
              className="admin-edit-error"
              role="alert"
            >
              {error}
            </p>
          )}

          <button
            className="admin-edit-save"
            disabled={saving}
            type="submit"
          >
            {saving
              ? 'Saving...'
              : 'Save Draft Changes'}
          </button>
        </form>
      )}
    </section>
  );
}

export default AdminEditEventPage;
