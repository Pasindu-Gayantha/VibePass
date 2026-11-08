
import { useParams } from 'react-router-dom';

function PaymentStatusPage() {
  const { orderId } = useParams();

  return (
    <div>
      <h1>Payment Status</h1>
      <p>Order ID: {orderId}</p>
      <p>Your payment status will appear here.</p>
    </div>
  );
}

export default PaymentStatusPage;
