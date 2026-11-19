
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getEventById } from '../services/eventService';
import { supabase } from '../services/supabaseClient';
import { apiRequest } from '../services/apiClient';
import './CheckoutPage.css';

function CheckoutPage() {
  const { eventId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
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
  const [promoChecking, setPromoChecking] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState('credit_debit_card');

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [savedName, setSavedName] = useState('');
  const [savedPhone, setSavedPhone] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingError, setBookingError] = useState('');

  const bookingKeyRef = useRef(null);
  const bookingLockRef = useRef(false);
  const promoRequestRef = useRef(0);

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
      promoRequestRef.current += 1;
      setShowPromo(false);
      setPromoInput('');
      setPromoPreview(null);
      setPromoMessage('');
      setPromoChecking(false);
      bookingKeyRef.current = null;

      if (
        !tierId ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 10
      ) {
        setEvent(null);
        setError('Invalid booking selection.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');

      try {
        const data = await getEventById(eventId);

        if (active) {
          setEvent(data);
        }
      } catch (err) {
        if (active) {
          setEvent(null);
          setError(err.message || 'Failed to load event.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadEvent();

    return () => {
      active = false;
    };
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
      setSaveError(
        'Please enter a valid full name (2-100 characters).'
      );
      return;
    }

    const phonePattern = /^(?:07\d{8}|\+947\d{8})$/;

    if (!phonePattern.test(cleanPhone)) {
      setSaveError(
        'Enter a valid phone number, e.g. 0771234567 or +94771234567.'
      );
      return;
    }

    if (!user?.id) {
      setSaveError(
        'Your session is unavailable. Please log in again.'
      );
      return;
    }

    setSaving(true);

    try {
      const { data, error: updateError } = await supabase
        .from('user_profiles')
        .update({
          full_name: cleanName,
          phone: cleanPhone,
        })
        .eq('id', user.id)
        .select('full_name, phone')
        .single();

      if (updateError) throw updateError;

      if (!data) {
        throw new Error(
          'No profile row was returned after updating.'
        );
      }

      setSavedName(data.full_name || '');
      setSavedPhone(data.phone || '');
      setFullName(data.full_name || '');
      setPhone(data.phone || '');
      setIsEditing(false);

      setSaveSuccess(
        'Your details have been saved successfully.'
      );
    } catch (err) {
      console.error('Profile update error:', err);

      setSaveError(
        err?.message ||
          'Could not save your details. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  }

  function clearPromo() {
    promoRequestRef.current += 1;

    setPromoInput('');
    setPromoPreview(null);
    setPromoMessage('');
    setPromoChecking(false);
    bookingKeyRef.current = null;
  }

  async function handlePromoPreview() {
    if (promoChecking || bookingBusy) return;

    const code = promoInput.trim().toUpperCase();
    const requestId = ++promoRequestRef.current;

    setPromoPreview(null);
    setPromoMessage('');

    if (!code) {
      setPromoMessage('Please enter a promo code.');
      return;
    }

    if (!['WELCOME20', 'WEEKEND10'].includes(code)) {
      setPromoMessage('This promo code is invalid.');
      return;
    }

    if (!event || !tierId) {
      setPromoMessage('Event details are unavailable.');
      return;
    }

    setPromoChecking(true);

    try {
      const {
        data: sessionResult,
        error: sessionError,
      } = await supabase.auth.getSession();

      const token = sessionResult?.session?.access_token;

      if (sessionError || !token) {
        throw new Error(
          'Please log in to use promo codes.'
        );
      }

      const response = await apiRequest('/promos/validate', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          code,
          tier_id: tierId,
          quantity,
        }),
      });

      if (requestId !== promoRequestRef.current) return;

      const result = response?.data;

      const percent = Number(result?.discount_percent);
      const finalAmount = Number(result?.final_amount);
      const originalAmount = Number(result?.original_amount);
      const discountAmount = Number(result?.discount_amount);

      if (
        result?.code !== code ||
        !Number.isFinite(percent) ||
        percent < 0 ||
        percent > 100 ||
        !Number.isFinite(finalAmount) ||
        !Number.isFinite(originalAmount) ||
        !Number.isFinite(discountAmount)
      ) {
        throw new Error('Invalid promo response from the server.');
      }

      setPromoPreview({
        code: result.code,
        percent,
        originalAmount,
        discountAmount,
        finalAmount,
      });

      setPromoMessage(
        'Promo eligible! Final discount will be verified when booking.'
      );
    } catch (err) {
      if (requestId !== promoRequestRef.current) return;

      setPromoPreview(null);
      setPromoMessage(
        err.message ||
          'This promo code cannot be applied.'
      );
    } finally {
      if (requestId === promoRequestRef.current) {
        setPromoChecking(false);
      }
    }
  }

  async function handleConfirmBooking() {
    if (bookingLockRef.current || bookingBusy || promoChecking) {
      return;
    }

    bookingLockRef.current = true;
    setBookingError('');

    if (!user?.id || !user?.email) {
      setBookingError(
        'Please log in to complete your booking.'
      );
      bookingLockRef.current = false;
      return;
    }

    if (isEditing || saving) {
      setBookingError(
        'Please save your profile changes before booking.'
      );
      bookingLockRef.current = false;
      return;
    }

    if (showPromo && promoInput.trim() && !promoPreview) {
      setBookingError(
        'Please validate your promo code or remove it before booking.'
      );
      bookingLockRef.current = false;
      return;
    }

    const cleanName = savedName.trim();
    const cleanPhone = savedPhone
      .trim()
      .replace(/[\s-]/g, '');

    if (
      cleanName.length < 2 ||
      cleanName.length > 100 ||
      !/^(?:07\d{8}|\+947\d{8})$/.test(cleanPhone)
    ) {
      setBookingError(
        'Please use Edit Details to enter a valid name and phone number.'
      );
      bookingLockRef.current = false;
      return;
    }

    bookingKeyRef.current ||= crypto.randomUUID();

    setBookingBusy(true);

    try {
      const {
        data: sessionResult,
        error: sessionError,
      } = await supabase.auth.getSession();

      const token = sessionResult?.session?.access_token;

      if (sessionError || !token) {
        throw new Error(
          'Your login session expired. Please log in again.'
        );
      }

      const response = await apiRequest('/orders', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          tier_id: tierId,
          quantity,
          customer_name: cleanName,
          customer_email: user.email,
          customer_phone: cleanPhone,
          payment_method: paymentMethod,
          promo_code: promoPreview?.code || null,
          idempotency_key: bookingKeyRef.current,
        }),
      });

      const orderId = response?.data?.id;

      if (!orderId) {
        throw new Error(
          'The server did not return an order ID. Check your booking history before retrying.'
        );
      }

      // The confirmation/cancellation popup is on this page.
      // Do not automatically confirm demo payment here.
      navigate(`/payment-status/${orderId}`);
    } catch (err) {
      setBookingError(
        err.message || 'Booking failed. Please try again.'
      );
    } finally {
      setBookingBusy(false);
      bookingLockRef.current = false;
    }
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

        <p role="alert">
          {error || 'Event not found.'}
        </p>

        <Link to={`/events/${eventId}/book`}>
          Back to Booking
        </Link>
      </section>
    );
  }

  const tier = (event.ticket_tiers || []).find(
    (item) => String(item.id) === String(tierId)
  );

  const price = tier ? Number(tier.price) : NaN;
  const available = tier
    ? Number(tier.available_quantity)
    : 0;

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

        <p>
          Your selected ticket type or quantity
          is no longer available. Please select again.
        </p>

        <Link to={`/events/${eventId}/book`}>
          Back to Booking
        </Link>
      </section>
    );
  }

  const total = price * quantity;

  const discountPercent = promoPreview?.percent || 0;
  const previewDiscount = promoPreview?.discountAmount || 0;
  const previewTotal = promoPreview?.finalAmount ?? total;

  return (
    <section className="checkout-page">
      <div className="checkout-heading">
        <p className="checkout-label">
          VIBEPASS CHECKOUT
        </p>

        <h1>Review Your Booking</h1>

        <p>
          Check your ticket details before continuing.
        </p>
      </div>

      <div className="checkout-layout">
        <div className="checkout-card">
          <div className="checkout-info-header">
            <h2>Your Information</h2>

            {!isEditing && (
              <button
                type="button"
                className="checkout-edit-button"
                onClick={handleEdit}
              >
                ✎ Edit Details
              </button>
            )}
          </div>

          {isEditing ? (
            <form
              className="checkout-edit-form"
              onSubmit={handleSave}
            >
              <div className="checkout-form-field">
                <label htmlFor="checkout-full-name">
                  Full Name
                </label>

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
                <label htmlFor="checkout-email">
                  Email Address
                </label>

                <input
                  id="checkout-email"
                  type="email"
                  value={user?.email || ''}
                  readOnly
                  aria-readonly="true"
                  autoComplete="email"
                />

                <small>
                  Email cannot be changed here.
                </small>
              </div>

              <div className="checkout-form-field">
                <label htmlFor="checkout-phone">
                  Phone Number
                </label>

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

              {saveError && (
                <p
                  className="checkout-save-error"
                  role="alert"
                >
                  {saveError}
                </p>
              )}

              <div className="checkout-edit-actions">
                <button
                  type="submit"
                  className="checkout-save-button"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : 'Save Changes'}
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
                <strong>
                  {savedName || 'Not provided'}
                </strong>
              </div>

              <div className="checkout-detail">
                <span>Email Address</span>
                <strong>
                  {user?.email || 'Not available'}
                </strong>
              </div>

              <div className="checkout-detail">
                <span>Phone Number</span>
                <strong>
                  {savedPhone || 'Not provided'}
                </strong>
              </div>

              {saveSuccess && (
                <p
                  className="checkout-save-success"
                  role="status"
                >
                  {saveSuccess}
                </p>
              )}

              <p className="checkout-help">
                Your account email is used for booking
                identification and cannot be changed here.
              </p>
            </>
          )}

          <h2 className="checkout-payment-heading">
            Demo Payment Method
          </h2>

          <div className="checkout-payment-options">
            <label className="checkout-payment-option">
              <input
                type="radio"
                name="paymentMethod"
                value="credit_debit_card"
                checked={
                  paymentMethod === 'credit_debit_card'
                }
                onChange={() =>
                  setPaymentMethod('credit_debit_card')
                }
              />

              Credit / Debit Card (Demo)
            </label>

            <label className="checkout-payment-option">
              <input
                type="radio"
                name="paymentMethod"
                value="qr_payment"
                checked={
                  paymentMethod === 'qr_payment'
                }
                onChange={() =>
                  setPaymentMethod('qr_payment')
                }
              />

              QR Payment (Demo)
            </label>
          </div>

          <p className="checkout-help">
            This is a demonstration only.
            No real payment will be charged.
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
            <strong>
              LKR {price.toLocaleString('en-LK')}
            </strong>
          </div>

          <div className="checkout-promo">
            <label className="checkout-promo-toggle">
              <input
                type="checkbox"
                checked={showPromo}
                disabled={bookingBusy}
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
                    disabled={bookingBusy}
                    onChange={(e) => {
                      promoRequestRef.current += 1;
                      setPromoInput(
                        e.target.value.toUpperCase()
                      );
                      setPromoPreview(null);
                      setPromoMessage('');
                      setPromoChecking(false);
                      bookingKeyRef.current = null;
                    }}
                  />

                  <button
                    type="button"
                    onClick={handlePromoPreview}
                    disabled={promoChecking || bookingBusy}
                  >
                    {promoChecking
                      ? 'Checking...'
                      : 'Preview'}
                  </button>
                </div>

                {promoMessage && (
                  <p
                    className="checkout-promo-message"
                    role="status"
                  >
                    {promoMessage}
                  </p>
                )}

                {promoPreview && (
                  <button
                    type="button"
                    className="checkout-promo-remove"
                    disabled={bookingBusy}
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
              <span>
                Preview Discount ({discountPercent}%)
              </span>

              <strong>
                - LKR{' '}
                {previewDiscount.toLocaleString('en-LK')}
              </strong>
            </div>
          )}

          <div className="checkout-total">
            <span>
              {promoPreview
                ? 'Preview Total'
                : 'Estimated Total'}
            </span>

            <strong>
              LKR {previewTotal.toLocaleString('en-LK')}
            </strong>
          </div>

          {promoPreview && (
            <p className="checkout-promo-notice">
              This discount is eligible for preview.
              Final validation happens during booking.
            </p>
          )}

          <p className="checkout-help">
            Final price and ticket availability
            will be verified by the backend.
          </p>

          {bookingError && (
            <p
              className="checkout-save-error"
              role="alert"
            >
              {bookingError}
            </p>
          )}

          <button
            type="button"
            className="primary-button checkout-submit"
            onClick={handleConfirmBooking}
            disabled={
              bookingBusy ||
              promoChecking ||
              saving ||
              isEditing ||
              !user?.id
            }
          >
            {bookingBusy
              ? 'Creating Booking...'
              : 'Confirm Booking'}
          </button>

          <Link
            to={`/events/${eventId}/book`}
            className="checkout-back"
          >
            Back to Booking
          </Link>
        </div>
      </div>
    </section>
  );
}

export default CheckoutPage;
