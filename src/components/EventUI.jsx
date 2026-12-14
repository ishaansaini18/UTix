import { Link } from "react-router-dom";

export function money(price) {
  return price === 0 ? "Free" : `₹${price}`;
}

export function formatDate(date) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function isUpcoming(event) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  return event.date >= today;
}

export function EventCard({ event, wishlisted, onWishlistToggle }) {
  const upcoming = isUpcoming(event);
  return (
    <article className={upcoming ? "event-card" : "event-card past-event-card"}>
      {upcoming && <button className={`wishlist-toggle ${wishlisted ? "saved" : ""}`} aria-label={wishlisted ? `Remove ${event.title} from wishlist` : `Add ${event.title} to wishlist`} aria-pressed={wishlisted} onClick={() => onWishlistToggle(event.id)}>{wishlisted ? "♥" : "♡"}</button>}
      <Link className="event-card-link" to={`/events/${encodeURIComponent(event.id)}`} aria-label={`View details for ${event.title}`}>
        <div className={`event-visual ${event.class || ""}`}>
          <span className="badge">{event.category}</span>
          {!upcoming && <span className="past-event-status">Completed</span>}
          {event.icon}
        </div>

      <div className="event-body">
        <h3>{event.title}</h3>
        <div className="meta">
          <span>
            📅 {formatDate(event.date)} • {event.time}
          </span>
          <span>📍 {event.venue}</span>
        </div>
        <p className="muted" style={{ fontSize: ".84rem", marginBottom: 15 }}>
          {event.description}
        </p>

        <div className="card-actions">
          <span className="price">{money(event.price)}</span>
          <span className="small-btn">View event details</span>
        </div>
      </div>
      </Link>
    </article>
  );
}

export function EventSearch({
  filters,
  setFilters,
  buttonText = "Filter Events",
}) {
  return (
    <form className="search-panel" onSubmit={(event) => event.preventDefault()}>
      <input
        value={filters.query}
        onChange={(event) =>
          setFilters({ ...filters, query: event.target.value })
        }
        type="search"
        placeholder="Search events"
        aria-label="Search events"
      />

      <select
        value={filters.sort || "date-asc"}
        onChange={(event) => setFilters({ ...filters, sort: event.target.value })}
        aria-label="Sort events"
      >
        <option value="date-asc">Soonest</option>
        <option value="date-desc">Latest</option>
        <option value="price-asc">Price: low to high</option>
        <option value="price-desc">Price: high to low</option>
      </select>

      <select
        value={filters.category}
        onChange={(event) =>
          setFilters({ ...filters, category: event.target.value })
        }
        aria-label="Event category"
      >
        <option>All Categories</option>
        {["Technical", "Cultural", "Sports", "Workshops"].map((category) => (
          <option key={category}>{category}</option>
        ))}
      </select>

      <input
        value={filters.date}
        onChange={(event) =>
          setFilters({ ...filters, date: event.target.value })
        }
        type="date"
        aria-label="Event date"
      />

      <button type="submit">{buttonText}</button>
    </form>
  );
}

export function EmptyEvents() {
  return (
    <div className="empty" style={{ gridColumn: "1/-1" }}>
      No events match your search.
    </div>
  );
}
