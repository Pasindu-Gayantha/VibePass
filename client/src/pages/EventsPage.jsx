
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getPublishedEvents } from '../services/eventService';
import './EventsPage.css';

function getSriLankaDate(value) {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Colombo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const getPart = (type) =>
    parts.find((part) => part.type === type)?.value || '';

  return `${getPart('year')}-${getPart('month')}-${getPart('day')}`;
}

function EventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchParams, setSearchParams] = useSearchParams();

  const selectedCategory = searchParams.get('category') || 'all';
  const location = searchParams.get('location') || '';
  const selectedDate = searchParams.get('date') || '';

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
          setError('Unable to load events. Please try again.');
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

  const categories = useMemo(() => {
    const categoryMap = new Map();

    events.forEach((event) => {
      const category = event.categories;

      if (category?.slug && category?.name) {
        categoryMap.set(category.slug, category.name);
      }
    });

    return [...categoryMap.entries()].sort((a, b) =>
      a[1].localeCompare(b[1])
    );
  }, [events]);

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const matchCategory =
        selectedCategory === 'all' ||
        event.categories?.slug === selectedCategory;

      const matchLocation =
        !location.trim() ||
        (event.venue || '')
          .toLowerCase()
          .includes(location.trim().toLowerCase());

      const matchDate =
        !selectedDate ||
        getSriLankaDate(event.event_date) === selectedDate;

      return matchCategory && matchLocation && matchDate;
    });
  }, [events, selectedCategory, location, selectedDate]);

  function updateFilter(name, value) {
    const next = new URLSearchParams(searchParams);

    if (!value || (name === 'category' && value === 'all')) {
      next.delete(name);
    } else {
      next.set(name, value);
    }

    setSearchParams(next);
  }

  function clearFilters() {
    setSearchParams({});
  }

  return (
    <section className="all-events-page">
      <div className="all-events-container">
        <div className="all-events-heading">
          <p className="all-events-eyebrow">
            DISCOVER YOUR NEXT EXPERIENCE
          </p>

          <h1>Explore All Events</h1>

          <p>
            Discover concerts, EDM festivals, acoustic nights
            and DJ events across Sri Lanka.
          </p>
        </div>

        <div className="all-events-filters">
          <div className="all-events-filter">
            <label htmlFor="events-category">
              Category
            </label>

            <select
              id="events-category"
              value={selectedCategory}
              onChange={(e) =>
                updateFilter('category', e.target.value)
              }
            >
              <option value="all">All Categories</option>

              {categories.map(([slug, name]) => (
                <option key={slug} value={slug}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div className="all-events-filter">
            <label htmlFor="events-location">
              Location
            </label>

            <input
              id="events-location"
              type="text"
              placeholder="City or venue"
              value={location}
              onChange={(e) =>
                updateFilter('location', e.target.value)
              }
            />
          </div>

          <div className="all-events-filter">
            <label htmlFor="events-date">
              Event Date
            </label>

            <div className="all-events-date-wrapper">
             <input
              id="events-date"
              type="date"
              value={selectedDate}
              onChange={(e) =>
                updateFilter('date', e.target.value)
              }
             />
             <div
              className="all-events-date-mobile-display"
              aria-hidden="true"
             >
              {selectedDate
                ? selectedDate.split("-").reverse().join("/")
                : "Select date"}
             </div>
            </div>
          </div>

          <button
            type="button"
            className="all-events-clear"
            onClick={clearFilters}
          >
            Clear Filters
          </button>
        </div>

        <div className="all-events-results-heading">
          <h2>Upcoming Events</h2>

          {!loading && !error && (
            <span>
              {filteredEvents.length} event(s) found
            </span>
          )}
        </div>

        {loading && (
          <p className="all-events-message" role="status">
            Loading events...
          </p>
        )}

        {error && (
          <p className="all-events-message" role="alert">
            {error}
          </p>
        )}

        {!loading &&
          !error &&
          filteredEvents.length === 0 && (
            <div className="all-events-empty">
              <h3>No Events Found</h3>
              <p>
                Try another category, location or date.
              </p>

              <button
                type="button"
                onClick={clearFilters}
              >
                Show All Events
              </button>
            </div>
          )}

        {!loading &&
          !error &&
          filteredEvents.length > 0 && (
            <div className="all-events-grid">
              {filteredEvents.map((event) => {
                const prices = (event.ticket_tiers || [])
                  .map((tier) => Number(tier.price))
                  .filter(
                    (price) =>
                      Number.isFinite(price) && price >= 0
                  );

                const startingPrice = prices.length
                  ? Math.min(...prices)
                  : null;

                const formattedDate = event.event_date
                  ? new Date(event.event_date)
                      .toLocaleDateString('en-LK', {
                        timeZone: 'Asia/Colombo',
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })
                  : 'Date TBA';

                return (
                  <article
                    className="all-events-card"
                    key={event.id}
                  >
                    {event.banner_url ? (
                      <img
                        src={event.banner_url}
                        alt={event.title}
                        loading="lazy"
                      />
                    ) : (
                      <div className="all-events-placeholder">
                        VibePass Event
                      </div>
                    )}

                    <div className="all-events-card-body">
                      <p
                        className={`all-events-category category-${event.categories?.slug || 'other'}`}
                      >
                        {event.categories?.name || 'Event'}
                      </p> 

                      <h3>{event.title}</h3>

                      <p className="all-events-detail">
                        {formattedDate}
                      </p>

                      <p className="all-events-detail">
                        {event.venue || 'Venue TBA'}
                      </p>

                      <p className="all-events-price">
                        {startingPrice !== null
                          ? `From LKR ${startingPrice.toLocaleString('en-LK')}`
                          : 'Price TBA'}
                      </p>

                      <Link
                        to={`/events/${event.id}`}
                        className="all-events-view-button"
                      >
                        View Details
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
      </div>
    </section>
  );
}

export default EventsPage;
