
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getEventById } from '../services/eventService';

function EventDetailsPage() {
  const { eventId } = useParams();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadEvent() {
      setLoading(true);
      setError('');

      try {
        const data = await getEventById(eventId);

        if (active) {
          setEvent(data);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load event.');
          setEvent(null);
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
  }, [eventId]);

  if (loading) {
    return <p>Loading event details...</p>;
  }

  if (error || !event) {
    return (
      <section>
        <h1>Event Not Found</h1>
        <p>{error || 'This event is not available.'}</p>
        <Link to="/events">Back to Events</Link>
      </section>
    );
  }

  const ticketTiers = [...(event.ticket_tiers || [])]
    .sort((a, b) => Number(a.price) - Number(b.price));

  return (
    <section>
      <h1>{event.title}</h1>

      {event.banner_url && (
        <img
          src={event.banner_url}
          alt={event.title}
          width="350"
          loading="lazy"
        />
      )}

      <p>
        <strong>Category:</strong>{' '}
        {event.categories?.name || 'Not available'}
      </p>

      <p>
        <strong>Venue:</strong> {event.venue || 'TBA'}
      </p>

      <p>
        <strong>Date:</strong>{' '}
        {event.event_date
          ? new Date(event.event_date).toLocaleString('en-LK', {
              timeZone: 'Asia/Colombo',
              dateStyle: 'long',
              timeStyle: 'short',
            })
          : 'TBA'}
      </p>

      <h2>About This Event</h2>
      <p>{event.description || 'No description available.'}</p>

      <h2>Available Ticket Types</h2>

      {ticketTiers.length === 0 ? (
        <p>No ticket types available.</p>
      ) : (
        ticketTiers.map((tier) => (
          <div key={tier.id}>
            <h3>{tier.tier_name}</h3>

            <p>
              Price: LKR {Number(tier.price).toLocaleString('en-LK')}
            </p>

            <p>
              Available Tickets: {tier.available_quantity}
            </p>

            {tier.available_quantity > 0 ? (
              <Link to={`/events/${event.id}/book`}>
                Book Tickets
              </Link>
            ) : (
              <p>Sold Out</p>
            )}
          </div>
        ))
      )}

      <p>
        <Link to="/events">Back to All Events</Link>
      </p>
    </section>
  );
}

export default EventDetailsPage;
