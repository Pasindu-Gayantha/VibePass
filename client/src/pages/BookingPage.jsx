
import { useParams } from 'react-router-dom';

function BookingPage() {
  const { eventId } = useParams();

  return (
    <div>
      <h1>Book Your Tickets</h1>
      <p>Booking for Event ID: {eventId}</p>
      <p>Select your ticket type and continue to booking.</p>
    </div>
  );
}

export default BookingPage;
