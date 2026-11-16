
import { useState } from 'react';
import './OrganizerInquiryPage.css';

function OrganizerInquiryPage() {
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');

  return (
    <>
      <section className="page-header">
        <h1>Host Your Event</h1>
        <p>
          Partner with VibePass to list your events
          and reach a wider audience.
        </p>
      </section>

      <section className="form-container">
        <div className="host-form-card">
          <h2>Submit an Event Proposal</h2>

          <p className="host-form-description">
            Enter your event details below.
            Your proposal will require Admin approval
            before the event can be published.
          </p>

          <form className="host-form">
            <div className="form-group">
              <label htmlFor="event-title">
                Event Title
              </label>

              <input
                type="text"
                id="event-title"
                name="event-title"
                placeholder="Enter event name"
                value={eventTitle}
                onChange={(e) => setEventTitle(e.target.value)}
                required
                maxLength={150}
              />
            </div>

            <div className="form-group">
              <label htmlFor="event-date">
                Event Date
              </label>

              <input
                type="date"
                id="event-date"
                name="event-date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                required
              />
            </div>

            <p className="host-form-note">
              Proposal submission will be enabled
              after backend integration.
            </p>

            <button
              type="button"
              className="primary-button"
              disabled
            >
              Submit Event
            </button>
          </form>
        </div>
      </section>
    </>
  );
}

export default OrganizerInquiryPage;
