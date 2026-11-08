
import { useParams } from 'react-router-dom';

function EventDetailsPage() {
  const { eventId } = useParams();

  return (
    <div>
      <h1>Event Details</h1>
      <p>Event ID: {eventId}</p>
      <p>View event information and available tickets here.</p>
    </div>
  );
}

export default EventDetailsPage;
