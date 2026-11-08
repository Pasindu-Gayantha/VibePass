
import { useParams } from 'react-router-dom';

function CheckoutPage() {
  const { eventId } = useParams();

  return (
    <div>
      <h1>Checkout</h1>
      <p>Checkout for Event ID: {eventId}</p>
      <p>Review your tickets and confirm your booking.</p>
    </div>
  );
}

export default CheckoutPage;
