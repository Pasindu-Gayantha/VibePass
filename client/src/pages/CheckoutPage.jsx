import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getEventById } from '../services/eventService';
import { supabase } from '../services/supabaseClient';
import './CheckoutPage.css';

function CheckoutPage() {
  const { eventId } = useParams();
  const location = useLocation();
  const { user, profile } = useAuth();

  const tierId = location.state?.tierId;
  const quantity = Number(location.state?.quantity);

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showPromo, setShowPromo] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const [promoPreview, setPromoPreview] = useState(null);
  const [promoMessage, setPromoMessage] = useState('');

  const [paymentMethod, setPaymentMethod] = useState('credit_debit_card');

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [savedName, setSavedName] = useState('');
  const [savedPhone, setSavedPhone] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  useEffect(() => {
    const name = profile?.full_name || '';
    const phoneNumber = profile?.phone || '';
    setFullName(name);
    setPhone(phoneNumber);
    setSavedName(name);
    setSavedPhone(phoneNumber);
  }, [profile?.full_name, profile?.phone]);

  useEffect(() => {
    let active = true;

    async function loadEvent() {
      // A new booking selection must not inherit an old preview.
      setShowPromo(false);
      setPromoInput('');
      setPromoPreview(null);
      setPromoMessage('');

      if (!tierId || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
        setEvent(null);
        setError('Invalid booking selection.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');
      try {
        const data = await getEventById(eventId);
        if (active) setEvent(data);
      } catch (err) {
        if (active) {
          setEvent(null);
          setError(err.message || 'Failed to load event.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadEvent();
    return () => { active = false; };
  }, [eventId, tierId, quantity]);

  function handleEdit() {
    setFullName(savedName);
    setPhone(savedPhone);
    setSaveError('');
    setSaveSuccess('');
    setIsEditing(true);
  }

  function handleCancel() {
    setFullName(savedName);
    setPhone(savedPhone);
    setSaveError('');
    setIsEditing(false);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (saving) return;
    setSaveError('');
    setSaveSuccess('');

    const cleanName = fullName.trim();
    const cleanPhone = phone.trim().replace(/[\s-]/g, '');

    if (cleanName.length < 2 || cleanName.length > 100) {
      setSaveError('Please enter a valid full name (2-100 characters).');
      return;
    }

    const phonePattern = /^(?:07\d{8}|\+947\d{8})$/;
    if (!phonePattern.test(cleanPhone)) {
      setSaveError('Enter a valid phone number, e.g. 0771234567 or +94771234567.');
      return;
    }

    if (!user?.id) {
      setSaveError('Your session is unavailable. Please log in again.');
      return;
    }

    setSaving(true);
    try {
      const { data, error: updateError } = await supabase
        .from('user_profiles')
        .update({ full_name: cleanName, phone: cleanPhone })
        .eq('id', user.id)
        .select('full_name, phone')
        .single();

      if (updateError) throw updateError;
      if (!data) throw new Error('No profile row was returned after updating.');

      setSavedName(data.full_name || '');
      setSavedPhone(data.phone || '');
      setFullName(data.full_name || '');
      setPhone(data.phone || '');
      setIsEditing(false);
      setSaveSuccess('Your details have been saved successfully.');
    } catch (err) {
      console.error('Profile update error:', {
        code: err?.code || 'N/A',
        message: err?.message || 'Unknown error',
        details: err?.details || 'N/A',
        hint: err?.hint || 'N/A',
        status: err?.status || 'N/A',
      });
      setSaveError(err?.message || 'Could not save your details. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  function clearPromo() {
    setPromoInput('');
    setPromoPreview(null);
    setPromoMessage('');
  }

  function handlePromoPreview() {
    const code = promoInput.trim().toUpperCase();
    setPromoPreview(null);

    if (!code) {
      setPromoMessage('Please enter a promo code.');
      return;
    }
    if (!event) {
      setPromoMessage('Event details are unavailable.');
      return;
    }

    // UI preview only: this does not read claims, apply a discount or write to DB.
    if (code === 'WELCOME20') {
      setPromoPreview({ code, percent: 20 });
      setPromoMessage('20% preview only. First-booking eligibility is not verified.');
      return;
    }

    if (code === 'WEEKEND10') {
      if (!event.event_date) {
        setPromoMessage('Event date is unavailable.');
        return;
      }
      const date = new Date(event.event_date);
      if (Number.isNaN(date.getTime())) {
        setPromoMessage('Event date is invalid.');
        return;
      }
      const day = new Intl.DateTimeFormat('en-US', {
        weekday: 'short',
        timeZone: 'Asia/Colombo',
      }).format(date);
      if (day !== 'Sat' && day !== 'Sun') {
        setPromoMessage('This promo preview is for weekend events only.');
        return;
      }
      setPromoPreview({ code, percent: 10 });
      setPromoMessage('10% preview only. Account eligibility is not verified.');
      return;
    }

    setPromoMessage('Unknown promo code.');
  }

  if (loading) {
    return (
      <section className="checkout-page">
        <p role="status">Loading checkout details...</p>
      </section>
    );
  }

  if (error || !event) {
    return (
      <section className="checkout-page">
        <h1>Checkout Unavailable</h1>
        <p role="alert">{error || 'Event not found.'}</p>
        <Link to={`/events/${eventId}/book`}>Back to Booking</Link>
      </section>
    );
  }

  const tier = (event.ticket_tiers || []).find(
    (item) => String(item.id) === String(tierId)
  );
  const price = tier ? Number(tier.price) : NaN;
  const available = tier ? Number(tier.available_quantity) : 0;
  const validSelection =
    Boolean(tier) &&
    Number.isFinite(price) &&
    price >= 0 &&
    Number.isFinite(available) &&
    available >= quantity &&
    Number.isInteger(quantity) &&
    quantity >= 1 &&
    quantity <= 10;

  if (!validSelection) {
    return (
      <section className="checkout-page">
        <h1>Booking Selection Unavailable</h1>
        <p>Your selected ticket type or quantity is no longer available. Please select again.</p>
        <Link to={`/events/${eventId}/book`}>Back to Booking</Link>
      </section>
    );
  }

  const total = price * quantity;
  const discountPercent = promoPreview?.percent || 0;
  const previewDiscount = total * discountPercent / 100;
  const previewTotal = total - previewDiscount;

  return (
    <section className="checkout-page">
      <div className="checkout-heading">
        <p className="checkout-label">VIBEPASS CHECKOUT</p>
        <h1>Review Your Booking</h1>
        <p>Check your ticket details before continuing.</p>
      </div>

      <div className="checkout-layout">
        <div className="checkout-card">
          <div className="checkout-info-header">
            <h2>Your Information</h2>
            {!isEditing && (
              <button type="button" className="checkout-edit-button" onClick={handleEdit}>
                ✎ Edit Details
              </button>
            )}
          </div>

          {isEditing ? (
            <form className="checkout-edit-form" onSubmit={handleSave}>
              <div className="checkout-form-field">
                <label htmlFor="checkout-full-name">Full Name</label>
                <input
                  id="checkout-full-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  autoComplete="name"
                  maxLength={100}
                  placeholder="Enter your full name"
                  required
                />
              </div>
              <div className="checkout-form-field">
                <label htmlFor="checkout-email">Email Address</label>
                <input
                  id="checkout-email"
                  type="email"
                  value={user?.email || ''}
                  readOnly
                  aria-readonly="true"
                  autoComplete="email"
                />
                <small>Email cannot be changed here.</small>
              </div>
              <div className="checkout-form-field">
                <label htmlFor="checkout-phone">Phone Number</label>
                <input
                  id="checkout-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete="tel"
                  placeholder="0771234567"
                  required
                />
              </div>
              {saveError && <p className="checkout-save-error" role="alert">{saveError}</p>}
              <div className="checkout-edit-actions">
                <button type="submit" className="checkout-save-button" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  className="checkout-cancel-button"
                  onClick={handleCancel}
                  disabled={saving}
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="checkout-detail">
                <span>Full Name</span>
                <strong>{savedName || 'Not provided'}</strong>
              </div>
              <div className="checkout-detail">
                <span>Email Address</span>
                <strong>{user?.email || 'Not available'}</strong>
              </div>
              <div className="checkout-detail">
                <span>Phone Number</span>
                <strong>{savedPhone || 'Not provided'}</strong>
              </div>
              {saveSuccess && <p className="checkout-save-success" role="status">{saveSuccess}</p>}
              <p className="checkout-help">
                Your account email is used for booking identification and cannot be changed here.
              </p>
            </>
          )}

          <h2 className="checkout-payment-heading">Demo Payment Method</h2>
          <div className="checkout-payment-options">
            <label className="checkout-payment-option">
              <input
                type="radio"
                name="paymentMethod"
                value="credit_debit_card"
                checked={paymentMethod === 'credit_debit_card'}
                onChange={() => setPaymentMethod('credit_debit_card')}
              />
              Credit / Debit Card (Demo)
            </label>
            <label className="checkout-payment-option">
              <input
                type="radio"
                name="paymentMethod"
                value="qr_payment"
                checked={paymentMethod === 'qr_payment'}
                onChange={() => setPaymentMethod('qr_payment')}
              />
              QR Payment (Demo)
            </label>
          </div>
          <p className="checkout-help">
            This is a demonstration only. No real payment will be charged.
          </p>
        </div>

        <div className="checkout-card checkout-summary">
          <h2>Order Summary</h2>
          <div className="checkout-detail">
            <span>Event</span>
            <strong>{event.title}</strong>
          </div>
          <div className="checkout-detail">
            <span>Ticket Type</span>
            <strong>{tier.tier_name}</strong>
          </div>
          <div className="checkout-detail">
            <span>Quantity</span>
            <strong>{quantity}</strong>
          </div>
          <div className="checkout-detail">
            <span>Ticket Price</span>
            <strong>LKR {price.toLocaleString('en-LK')}</strong>
          </div>

          <div className="checkout-promo">
            <label className="checkout-promo-toggle">
              <input
                type="checkbox"
                checked={showPromo}
                onChange={(e) => {
                  setShowPromo(e.target.checked);
                  clearPromo();
                }}
              />
              I have a promo code
            </label>

            {showPromo && (
              <>
                <div className="checkout-promo-input">
                  <input
                    type="text"
                    aria-label="Promo code"
                    value={promoInput}
                    maxLength={40}
                    placeholder="Enter promo code"
                    onChange={(e) => {
                      setPromoInput(e.target.value.toUpperCase());
                      setPromoPreview(null);
                      setPromoMessage('');
                    }}
                  />
                  <button type="button" onClick={handlePromoPreview}>Preview</button>
                </div>
                {promoMessage && (
                  <p className="checkout-promo-message" role="status">{promoMessage}</p>
                )}
                {promoPreview && (
                  <button
                    type="button"
                    className="checkout-promo-remove"
                    onClick={clearPromo}
                  >
                    Remove promo preview
                  </button>
                )}
              </>
            )}
          </div>

          {promoPreview && (
            <div className="checkout-discount-row">
              <span>Preview Discount ({discountPercent}%)</span>
              <strong>- LKR {previewDiscount.toLocaleString('en-LK')}</strong>
            </div>
          )}

          <div className="checkout-total">
            <span>{promoPreview ? 'Preview Total' : 'Estimated Total'}</span>
            <strong>LKR {previewTotal.toLocaleString('en-LK')}</strong>
          </div>
          {promoPreview && (
            <p className="checkout-promo-notice">
              This discount is a preview only. It has not been verified or applied to a booking.
            </p>
          )}
          <p className="checkout-help">
            Final price and availability will be verified by the backend.
          </p>
          <button type="button" className="primary-button checkout-submit" disabled>
            Confirm Booking (Coming Soon)
          </button>
          <Link to={`/events/${eventId}/book`} className="checkout-back">
            Back to Booking
          </Link>
        </div>
      </div>
    </section>
  );
}

export default CheckoutPage;
