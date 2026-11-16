
import './OffersPage.css';

function OffersPage() {
  return (
    <>
      <section className="page-header">
        <h1>Special Offers & Discounts</h1>

        <p>
          Check out the latest promotions and save on
          your next event ticket.
        </p>
      </section>

      <section className="offers-container">
        <div className="offer-grid">

          <article className="offer-card">
            <h3>Early Bird Discount</h3>
            <p>
              Get 20% off when you book tickets
              two weeks in advance.
            </p>
          </article>

          <article className="offer-card">
            <h3>Weekend Pass Promo</h3>
            <p>
              Special bundle price for all weekend
              events and concerts.
            </p>
          </article>

        </div>
      </section>
    </>
  );
}

export default OffersPage;
