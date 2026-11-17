
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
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

        <div className="offers-grid">
          {offers.map((offer) => (
            <article className="offers-card" key={offer.id}>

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
                  <span className="offers-badge">
                    COMING SOON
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
                  <span>{offer.code}</span>

                  <button
                    type="button"
                    onClick={() => handleCopy(offer.code)}
                  >
                    {copiedCode === offer.code
                      ? 'Copied!'
                      : 'Copy Code'}
                  </button>
                </div>

                <p className="offers-status-note">
                  Promo redemption will be available
                  after booking integration.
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
          ))}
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
