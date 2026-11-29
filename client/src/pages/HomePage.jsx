
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getPublishedEvents } from '../services/eventService';
import './HomePage.css';

function getSriLankaDate(value) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Colombo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find(
    (part) => part.type === 'year'
  )?.value;

  const month = parts.find(
    (part) => part.type === 'month'
  )?.value;

  const day = parts.find(
    (part) => part.type === 'day'
  )?.value;

  return `${year}-${month}-${day}`;
}

function HomePage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [category, setCategory] = useState('all');
  const [location, setLocation] = useState('');
  const [eventDate, setEventDate] = useState('');

  const [searchFilters, setSearchFilters] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadEvents() {
      setLoading(true);
      setError('');

      try {
        const data = await getPublishedEvents();

        if (active) {
          setEvents(data);
        }
      } catch (err) {
        console.error('Failed to load events:', err);

        if (active) {
          setError(
            'Unable to load events right now. Please try again.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadEvents();

    return () => {
      active = false;
    };
  }, []);

  // Categories from Supabase events
  const categories = useMemo(() => {
    const uniqueCategories = new Map();

    events.forEach((event) => {
      const item = event.categories;

      if (item?.id && item?.name) {
        uniqueCategories.set(item.id, item.name);
      }
    });

    return [...uniqueCategories.entries()].sort((a, b) =>
      a[1].localeCompare(b[1])
    );
  }, [events]);

  // Default: 9 events
  // Search: all matching events
  const displayedEvents = useMemo(() => {
    if (!searchFilters) {
      return events.slice(0, 9);
    }

    return events.filter((event) => {
      const categoryMatches =
        searchFilters.category === 'all' ||
        String(event.categories?.id) ===
          searchFilters.category;

      const locationMatches =
        !searchFilters.location ||
        (event.venue || '')
          .toLowerCase()
          .includes(searchFilters.location);

      const dateMatches =
        !searchFilters.eventDate ||
        getSriLankaDate(event.event_date) ===
          searchFilters.eventDate;

      return (
        categoryMatches &&
        locationMatches &&
        dateMatches
      );
    });
  }, [events, searchFilters]);

  function handleSearch(e) {
    e.preventDefault();

    setSearchFilters({
      category,
      location: location.trim().toLowerCase(),
      eventDate,
    });

    document
      .getElementById('home-event-results')
      ?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
  }

  function clearFilters() {
    setCategory('all');
    setLocation('');
    setEventDate('');
    setSearchFilters(null);
  }

  return (
    <>
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <p className="eyebrow">
            DISCOVER YOUR NEXT EXPERIENCE
          </p>

          <h1>
            Find Events.
            <br />
            Create Memories.
          </h1>

          <p className="hero-description">
            Explore concerts, festivals and unforgettable
            experiences around you.
          </p>

          {/* Event Search Bar */}
          <form
            className="home-search-form"
            onSubmit={handleSearch}
            role="search"
          >
            <div className="home-search-field">
              <label htmlFor="home-category">
                Category
              </label>

              <select
                id="home-category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value)
                }
              >
                <option value="all">
                  All Categories
                </option>

                {categories.map(([id, name]) => (
                  <option
                    key={id}
                    value={String(id)}
                  >
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div className="home-search-field">
              <label htmlFor="home-location">
                Location
              </label>

              <input
                id="home-location"
                type="text"
                value={location}
                onChange={(e) =>
                  setLocation(e.target.value)
                }
                placeholder="City or venue"
              />
            </div>

            <div className="home-search-field">
              <label htmlFor="home-date">
                Event Date
              </label>

              <div className="home-date-wrapper">
               <input
                id="home-date"
                type="date"
                value={eventDate}
                onChange={(e) =>
                  setEventDate(e.target.value)
                }
               />
               <div
                className="home-date-mobile-display"
                aria-hidden="true"
               >
                 {eventDate
                  ? eventDate.split("-").reverse().join("/")
                  : "Select date"}
               </div>
              </div>
            </div>

            <button
              type="submit"
              className="home-search-button"
              disabled={loading}
            >
              Search Events
            </button>
          </form>

          <div className="home-hero-link">
            <Link to="/events">
              Explore All Events →
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Events */}
      <section
        id="home-event-results"
        className="featured-events"
      >
        <div className="featured-events-header">
          <div>
            <p className="section-eyebrow">
              WHAT'S HAPPENING
            </p>

            <h2>
              {searchFilters
                ? 'Search Results'
                : 'Featured Events'}
            </h2>

            {searchFilters && !loading && !error && (
              <p className="home-results-count">
                {displayedEvents.length} event(s) found
              </p>
            )}
          </div>

          <div className="home-results-actions">
            {searchFilters && (
              <button
                type="button"
                className="home-clear-button"
                onClick={clearFilters}
              >
                Clear Filters
              </button>
            )}

            <Link
              to="/events"
              className="secondary-button"
            >
              View All Events
            </Link>
          </div>
        </div>

        {loading && (
          <p
            className="home-event-message"
            role="status"
          >
            Loading events...
          </p>
        )}

        {error && (
          <p
            className="home-event-message"
            role="alert"
          >
            {error}
          </p>
        )}

        {!loading &&
          !error &&
          displayedEvents.length === 0 && (
            <div className="home-no-results">
              <h3>No Events Found</h3>

              <p>
                {searchFilters
                  ? 'No events match your search. Try changing the category, location or date.'
                  : 'No upcoming events are available right now.'}
              </p>

              {searchFilters && (
                <button
                  type="button"
                  className="home-clear-button"
                  onClick={clearFilters}
                >
                  Show Featured Events
                </button>
              )}
            </div>
          )}

        {!loading &&
          !error &&
          displayedEvents.length > 0 && (
            <div className="event-grid">
              {displayedEvents.map((event) => {
                const prices = (
                  event.ticket_tiers || []
                )
                  .map((tier) =>
                    Number(tier.price)
                  )
                  .filter(
                    (price) =>
                      Number.isFinite(price) &&
                      price >= 0
                  );

                const startingPrice =
                  prices.length > 0
                    ? Math.min(...prices)
                    : null;

                return (
                  <article
                    className="event-card"
                    key={event.id}
                  >
                    {event.banner_url ? (
                      <img
                        src={event.banner_url}
                        alt={event.title}
                        loading="lazy"
                      />
                    ) : (
                      <div className="event-image-placeholder">
                        <span>
                          VibePass Event
                        </span>
                      </div>
                    )}

                    <div className="event-card-content">
                      <p
                        className={`event-category category-${event.categories?.slug || 'other'}`}
                        >
                        {event.categories?.name || 'Event'}
                      </p>

                      <h3>{event.title}</h3>

                      <p className="event-date-and-venue">
                        {event.venue ||
                          'Venue TBA'}
                      </p>

                      <p className="event-price">
                        {startingPrice !== null
                          ? `From LKR ${startingPrice.toLocaleString('en-LK')}`
                          : 'Price TBA'}
                      </p>

                      <Link
                        to={`/events/${event.id}`}
                        className="secondary-button"
                      >
                        View Details
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
      </section>
    </>
  );
}

export default HomePage;
