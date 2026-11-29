
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabaseClient';
import { apiRequest } from '../services/apiClient';
import './OffersPage.css';

const offers = [
  {
    id: 'welcome',
    title: 'New User Welcome Offer',
    discount: '20% OFF',
    code: 'WELCOME20',
    image: '/images/offers/welcome-offer.jpg',
    description:
      'Enjoy 20% off your first successful VibePass booking.',
    condition: 'First booking only • One use per account',
  },
  {
    id: 'weekend',
    title: 'Weekend Vibes Offer',
    discount: '10% OFF',
    code: 'WEEKEND10',
    image: '/images/offers/weekend-offer.jpg',
    description:
      'Get 10% off selected weekend event bookings.',
    condition: 'Eligible weekend events • One use per account',
  },
];

function OffersPage() {
  const { user } = useAuth();

  const [copiedCode, setCopiedCode] = useState('');
  const [promoStatus, setPromoStatus] = useState(null);
  const [loading, setLoading] = useState(Boolean(user));
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadPromoStatus() {
      if (!user) {
        setPromoStatus(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');
      setPromoStatus(null);

      try {
        const { data, error: authError } =
          await supabase.auth.getSession();

        const token = data.session?.access_token;

        if (authError || !token) {
          throw new Error('Please log in again.');
        }

        const result = await apiRequest('/promos/my-status', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (active) {
          setPromoStatus(result.data);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Could not load promo status.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPromoStatus();

    return () => {
      active = false;
    };
  }, [user?.id]);

  function getOfferState(offer) {
    if (!user) return 'login';
    if (loading || error || !promoStatus) return 'unavailable';

    const isWelcome = offer.code === 'WELCOME20';

    const claimed = isWelcome
      ? promoStatus.welcome20_claimed
      : promoStatus.weekend10_claimed;

    const reserved = isWelcome
      ? promoStatus.welcome20_reserved
      : promoStatus.weekend10_reserved;

    const eligible = isWelcome
      ? promoStatus.welcome20_eligible
      : promoStatus.weekend10_eligible;

    if (claimed) return 'claimed';
    if (reserved) return 'reserved';
    if (!eligible) return 'unavailable';

    return 'available';
  }

  async function handleCopy(code) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
    } catch {
      setCopiedCode('');
    }
  }

  return (
    <section className="offers-page">
      <div className="offers-wrapper">
        <div className="offers-heading">
          <p className="offers-eyebrow">
            VIBEPASS EXCLUSIVE DEALS
          </p>

          <h1>Special Offers & Discounts</h1>

          <p>
            Discover exclusive offers for your next
            unforgettable event experience.
          </p>
        </div>

        {error && user && (
          <p role="alert" style={{
            color: '#ff9eaf',
            textAlign: 'center',
            marginBottom: 20,
          }}>
            {error}
          </p>
        )}

        <div className="offers-grid">
          {offers.map((offer) => {
            const state = getOfferState(offer);
            const claimed = state === 'claimed';
            const reserved = state === 'reserved';
            const available = state === 'available';

            const label =
              claimed ? 'ALREADY CLAIMED' :
              reserved ? 'RESERVED' :
              available ? 'AVAILABLE' :
              state === 'login' ? 'LOGIN REQUIRED' :
              loading ? 'CHECKING...' : 'UNAVAILABLE';

            return (
              <article
                className="offers-card"
                key={offer.id}
                style={{
                  opacity: claimed ? 0.75 : 1,
                }}
              >
                <img
                  className="offers-card-image"
                  src={offer.image}
                  alt={offer.title}
                />

                <div className="offers-card-content">
                  <div className="offers-card-top">
                    <span className="offers-highlight">
                      {offer.discount}
                    </span>

                    <span
                      className="offers-badge"
                      style={{
                        color: claimed ? '#ffb5c7' : undefined,
                      }}
                    >
                      {label}
                    </span>
                  </div>

                  <h2>{offer.title}</h2>

                  <p className="offers-description">
                    {offer.description}
                  </p>

                  <p className="offers-condition">
                    {offer.condition}
                  </p>

                  <div className="offers-code-box">
                    <span>
                      {claimed ? 'Already Redeemed' : offer.code}
                    </span>

                    <button
                      type="button"
                      disabled={!available}
                      onClick={() => handleCopy(offer.code)}
                      style={{
                        opacity: available ? 1 : 0.5,
                        cursor: available
                          ? 'pointer'
                          : 'not-allowed',
                      }}
                    >
                      {claimed
                        ? 'Claimed'
                        : reserved
                          ? 'Reserved'
                          : copiedCode === offer.code
                            ? 'Copied!'
                            : 'Copy Code'}
                    </button>
                  </div>

                  <p className="offers-status-note">
                    {claimed
                      ? 'You have already used this offer on your account.'
                      : reserved
                        ? 'This offer is reserved by a pending booking.'
                        : available
                          ? 'Apply this code during checkout. Final eligibility is verified by the backend.'
                          : 'Promo availability is not confirmed.'}
                  </p>

                  {!user && (
                    <Link
                      to="/login"
                      className="offers-login-link"
                    >
                      Log in to use offers
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <div className="offers-cta">
          <h2>Ready for Your Next Experience?</h2>

          <p>
            Explore concerts, music festivals and live
            events across Sri Lanka.
          </p>

          <Link to="/events" className="offers-cta-button">
            Explore Events
          </Link>
        </div>
      </div>
    </section>
  );
}

export default OffersPage;
