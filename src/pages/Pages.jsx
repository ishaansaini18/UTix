import { useContext, useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  EmptyEvents,
  EventCard,
  EventSearch,
  formatDate,
  money,
} from "../components/EventUI";
import { AuthContext } from "../context/AuthContext";
import { useSelector } from "react-redux";

const API_BASE = import.meta.env.VITE_UTIX_API_BASE_URL || "http://127.0.0.1:8765/api";

const initialFilters = {
  query: "",
  category: "All Categories",
  date: "",
};

function campusToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

function filterEvents(events, filters) {
  return events.filter((event) => {
    const matchesText =
      !filters.query ||
      `${event.title} ${event.category} ${event.description}`
        .toLowerCase()
        .includes(filters.query.toLowerCase());

    const matchesCategory =
      filters.category === "All Categories" ||
      event.category === filters.category;

    const matchesDate = !filters.date || event.date === filters.date;
    const period = filters.eventStatus || "upcoming";
    const isPastEvent = Boolean(event.date) && event.date < campusToday();
    const matchesPeriod = period === "all" || (period === "past" ? isPastEvent : !isPastEvent);

    return matchesText && matchesCategory && matchesDate && matchesPeriod;
  });
}

function PageHero({ kicker, title, children }) {
  return (
    <section className="page-hero">
      <div className="container">
        <span className="section-kicker">{kicker}</span>
        <h1>{title}</h1>
        {children}
      </div>
    </section>
  );
}

export function Home({ events, book, wishlist = [], onWishlistToggle }) {
  const [filters, setFilters] = useState(initialFilters);
  const filtered = filterEvents(events, filters);

  return (
    <>
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-copy">
            <span className="eyebrow">Chitkara University Events</span>
            <h1>
              Experience. Engage. Excel. Only at{" "}
              <span className="red">Chitkara.</span>
            </h1>
            <p>
              Discover cultural, technical, sports and entertainment events.
              Book tickets, manage registrations and keep every campus
              experience in one place.
            </p>

            <div className="hero-buttons">
              <Link className="btn primary" to="/events">
                Explore Events
              </Link>
              <Link className="btn" to="/host">
                Host an Event
              </Link>
            </div>

            <EventSearch
              filters={filters}
              setFilters={setFilters}
              buttonText="Search Events"
            />
          </div>
        </div>
      </section>

      <section className="section" id="events">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="section-kicker">Featured events</span>
              <h2>What is happening next</h2>
            </div>
            <Link className="btn" to="/events">
              View all events
            </Link>
          </div>

          <div className="grid event-grid">
            {filtered.length ? (
              filtered
                .slice(0, 6)
                .map((event) => (
                  <EventCard key={event.id} event={event} onBook={book} wishlisted={wishlist.includes(event.id)} onWishlistToggle={onWishlistToggle} />
                ))
            ) : (
              <EmptyEvents />
            )}
          </div>
        </div>
      </section>

      <section className="section alt" id="categories">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="section-kicker">Find your vibe</span>
              <h2>Browse by category</h2>
            </div>
            <p>
              From coding marathons to cultural nights, discover activities that
              match your interests.
            </p>
          </div>

          <div className="grid category-grid">
            {[
              [
                "💻",
                "Technical",
                "Hackathons, coding contests and innovation showcases.",
              ],
              [
                "🎭",
                "Cultural",
                "Music, dance, theatre, literature and campus celebrations.",
              ],
              [
                "🏆",
                "Sports",
                "Tournaments, fitness challenges and team competitions.",
              ],
              [
                "🧠",
                "Workshops",
                "Hands-on learning with mentors, creators and industry experts.",
              ],
            ].map(([icon, name, copy]) => (
              <Link
                className="category-card"
                key={name}
                to={`/events?q=${name.toLowerCase()}`}
              >
                <div className="category-icon">{icon}</div>
                <h3>{name}</h3>
                <p>{copy}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="grid stats">
            {[
              ["50+", "Campus events"],
              ["4K+", "Student bookings"],
              ["30+", "Student clubs"],
              ["100%", "Digital tickets"],
            ].map(([number, label]) => (
              <div className="stat" key={label}>
                <strong>{number}</strong>
                <p>{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="cta">
        <div className="container cta-box">
          <div>
            <span className="section-kicker">Bring your idea alive</span>
            <h2>Planning a campus event?</h2>
            <p className="muted">
              Submit your proposal and let UTix help students discover it.
            </p>
          </div>
          <Link className="btn primary" to="/host">
            Host an Event
          </Link>
        </div>
      </section>
    </>
  );
}

export function Events({ events, book, loadStatus, wishlist = [], onWishlistToggle }) {
  const [params] = useSearchParams();
  const [filters, setFilters] = useState({
    ...initialFilters,
    query: params.get("q") || "",
    sort: "date-asc",
    eventStatus: "upcoming",
  });
  const [debouncedQuery, setDebouncedQuery] = useState(filters.query);
  const [page, setPage] = useState(1);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(filters.query), 350);
    return () => window.clearTimeout(timer);
  }, [filters.query]);
  useEffect(() => setPage(1), [debouncedQuery, filters.category, filters.date, filters.sort, filters.eventStatus]);
  const filtered = filterEvents(events, { ...filters, query: debouncedQuery }).sort((a, b) => {
    if (filters.sort === "price-asc") return Number(a.price) - Number(b.price);
    if (filters.sort === "price-desc") return Number(b.price) - Number(a.price);
    const dateOrder = String(a.date).localeCompare(String(b.date));
    return filters.sort === "date-desc" ? -dateOrder : dateOrder;
  });
  const pageSize = 6;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageEvents = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <>
      <PageHero kicker="Discover campus life" title="Explore Events">
        <p>
          Browse upcoming and completed campus events, or filter by category,
          date and price.
        </p>
      </PageHero>

      <section className="section">
        <div className="container">
          <EventSearch filters={filters} setFilters={setFilters} />
          <label className="event-period-filter">
            <span>Show events</span>
            <select value={filters.eventStatus} onChange={(event) => setFilters({ ...filters, eventStatus: event.target.value })} aria-label="Show upcoming or completed events">
              <option value="upcoming">Upcoming</option>
              <option value="past">Completed</option>
              <option value="all">All events</option>
            </select>
          </label>
          {loadStatus === "succeeded" && <p className="muted" role="status">{events.length} events loaded.</p>}
          <div className="grid event-grid" style={{ marginTop: 30 }}>
            {pageEvents.length ? (
              pageEvents.map((event) => (
                <EventCard key={event.id} event={event} onBook={book} wishlisted={wishlist.includes(event.id)} onWishlistToggle={onWishlistToggle} />
              ))
            ) : (
              <EmptyEvents />
            )}
          </div>
          {filtered.length > pageSize && <div className="pagination-controls" style={{ marginTop: 22 }}>
            <button className="small-btn secondary-btn" disabled={page === 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</button>
            <span aria-live="polite">Page {page} of {pageCount}</span>
            <button className="small-btn secondary-btn" disabled={page === pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}>Next</button>
          </div>}
        </div>
      </section>
    </>
  );
}

export function WishlistPage({ events, wishlist, onWishlistToggle }) {
  const upcomingSaved = events.filter((event) => wishlist.includes(event.id) && event.date >= campusToday());
  return <>
    <PageHero kicker="Saved for later" title="Events Wishlist">
      <p>Keep the upcoming campus events you want to attend in one place.</p>
    </PageHero>
    <section className="section"><div className="container"><div className="grid event-grid">
      {upcomingSaved.length ? upcomingSaved.map((event) => <EventCard key={event.id} event={event} wishlisted onWishlistToggle={onWishlistToggle} />) : <div className="empty" style={{ gridColumn: "1/-1" }}><h3>Your wishlist is empty</h3><p>Save upcoming events with the heart button to find them here.</p><Link className="btn primary" to="/events">Browse upcoming events</Link></div>}
    </div></div></section>
  </>;
}

export function EventDetails({ events, book, wishlist = [], onWishlistToggle }) {
  const { eventId } = useParams();
  const event = events.find((item) => item.id === eventId);
  const { user } = useContext(AuthContext);
  const [reviews, setReviews] = useState([]);
  const [reviewStatus, setReviewStatus] = useState("loading");
  const [reviewError, setReviewError] = useState("");
  const [attendeeCount, setAttendeeCount] = useState(0);
  const [attendeeCountIsDemo, setAttendeeCountIsDemo] = useState(false);
  const [branch, setBranch] = useState("");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [reviewMessage, setReviewMessage] = useState("");

  async function loadReviews() {
    setReviewStatus("loading");
    try {
      const response = await fetch(API_BASE + "/feedback?eventId=" + encodeURIComponent(eventId), { headers: { Accept: "application/json" } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Feedback could not be loaded.");
      setReviews(Array.isArray(data) ? data : data.reviews || []);
      setAttendeeCount(Number(data.attendeeCount || 0));
      setAttendeeCountIsDemo(Boolean(data.attendeeCountIsDemo));
      setReviewStatus("succeeded");
      setReviewError("");
    } catch (error) {
      setReviewError(error.message || "Could not connect to the feedback API.");
      setReviewStatus("failed");
    }
  }

  useEffect(() => { loadReviews(); }, [eventId]);

  async function submitReview(submitEvent) {
    submitEvent.preventDefault();
    setReviewMessage("");
    if (user?.role !== "student") {
      setReviewMessage("Sign in with your student account to share feedback.");
      return;
    }
    if (!branch.trim() || rating < 1 || !comment.trim()) {
      setReviewMessage("Add your branch, a star rating, and a comment.");
      return;
    }
    try {
      const response = await fetch(API_BASE + "/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
        body: new URLSearchParams({ eventId, reviewerName: user.name, reviewerEmail: user.email, branch: branch.trim(), rating: String(rating), comment: comment.trim() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Feedback could not be saved.");
      setReviewMessage("Thanks! Your feedback is now visible to students and organizers.");
      setComment("");
      await loadReviews();
    } catch (error) {
      setReviewMessage(error.message || "Feedback could not be saved. Please retry.");
    }
  }

  if (!event) return <NotFound />;
  const eventCompleted = event.date < campusToday();
  const averageRating = reviews.length ? reviews.reduce((sum, review) => sum + Number(review.rating), 0) / reviews.length : 0;

  return (
    <>
      <section className="page-hero event-detail-hero"><div className="container"><span className="section-kicker">{event.category} · Event details</span><h1>{event.title}</h1><p>{event.description}</p><div className="event-detail-meta"><span>📅 {formatDate(event.date)}</span><span>🕒 {event.time}</span><span>📍 {event.venue}</span><span>🎟️ {money(event.price)}</span></div>{event.date >= campusToday() ? <button className="btn primary" onClick={() => book(event)}>Book Ticket</button> : <span className="event-completed-note">This event has ended</span>}{event.date >= campusToday() && <button className={wishlist.includes(event.id) ? "btn wishlist-detail saved" : "btn wishlist-detail"} aria-pressed={wishlist.includes(event.id)} onClick={() => onWishlistToggle(event.id)}>{wishlist.includes(event.id) ? "♥ Saved to wishlist" : "♡ Add to wishlist"}</button>}</div></section>
      <section className="section"><div className="container event-detail-grid">
        <article className="panel event-feedback-panel"><span className="section-kicker">Student feedback</span><h2>Rate this event</h2><p className="muted">Share your branch, a five-star rating and a comment. Feedback is public to help students decide.</p>
          {eventCompleted ? user?.role === "student" ? <form className="form review-form" onSubmit={submitReview}>
            <label className="field"><span>Your branch</span><input value={branch} onChange={(e) => setBranch(e.target.value)} placeholder="e.g. CSE, ECE, MBA" maxLength={80} required /></label>
            <fieldset className="rating-field"><legend>Your rating</legend><div className="star-picker" role="radiogroup" aria-label="Choose a rating from one to five stars">{[1,2,3,4,5].map((value) => <button key={value} type="button" role="radio" aria-checked={rating === value} aria-label={value + " star" + (value > 1 ? "s" : "")} className={value <= rating ? "star selected" : "star"} onClick={() => setRating(value)}>★</button>)}</div></fieldset>
            <label className="field"><span>Comment</span><textarea value={comment} onChange={(e) => setComment(e.target.value)} minLength={3} maxLength={1000} rows={4} placeholder="What should other students know?" required /></label>
            <button className="btn primary" type="submit">Publish feedback</button>
            {reviewMessage && <p className="muted" role="status">{reviewMessage}</p>}
          </form> : <p className="muted">Please <Link to="/login">sign in as a student</Link> to leave feedback.</p> : <p className="muted">Ratings open after this event has taken place.</p>}
        </article>
        <article className="panel event-feedback-panel"><span className="section-kicker">Community rating</span><h2><span className="rating-number">{averageRating ? averageRating.toFixed(1) : "—"}</span> <span className="rating-stars" aria-label={averageRating.toFixed(1) + " out of 5 stars"}>{"★".repeat(Math.round(averageRating))}{"☆".repeat(5 - Math.round(averageRating))}</span></h2><p className="muted">{reviews.length} public {reviews.length === 1 ? "review" : "reviews"}</p>
          {reviewStatus === "loading" ? <p className="muted" role="status">Loading feedback…</p> : reviewStatus === "failed" ? <p className="error-note" role="alert">{reviewError || "Feedback could not be loaded."} <button className="small-btn" onClick={loadReviews}>Retry</button></p> : reviews.length ? <div className="public-reviews">{reviews.map((review) => <article className="public-review" key={review.id}><div className="review-heading"><strong>{review.reviewerName}</strong><span className="rating-stars" aria-label={review.rating + " out of 5 stars"}>{"★".repeat(Number(review.rating))}{"☆".repeat(5 - Number(review.rating))}</span></div><p className="muted">{review.branch} · {formatDate(review.createdAt.slice(0,10))}</p><p>{review.comment}</p></article>)}</div> : eventCompleted ? <p className="muted">No feedback yet. Be the first student to share a rating.</p> : <p className="muted">Ratings will appear here after the event.</p>}
        </article>
      </div></section>
    </>
  );
}

export function OrganizerEventInsights({ events }) {
  const { eventId } = useParams();
  const [reviews, setReviews] = useState([]);
  const [status, setStatus] = useState("loading");
  const [attendeeCount, setAttendeeCount] = useState(0);
  const event = events.find((item) => item.id === eventId);

  async function load() {
    setStatus("loading");
    try {
      const response = await fetch(API_BASE + "/feedback?eventId=" + encodeURIComponent(eventId), { headers: { Accept: "application/json" } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load event insights.");
      setReviews(Array.isArray(data) ? data : data.reviews || []);
      setAttendeeCount(Number(data.attendeeCount || 0));
      setStatus("succeeded");
    } catch {
      setStatus("failed");
    }
  }

  useEffect(() => { load(); }, [eventId]);
  if (!event) return <NotFound />;

  const average = reviews.length ? reviews.reduce((sum, review) => sum + Number(review.rating), 0) / reviews.length : 0;
  const branches = Object.entries(reviews.reduce((counts, review) => {
    const key = review.branch.trim().toUpperCase();
    counts[key] = (counts[key] || 0) + 1;
    return counts;
  }, {})).sort((a, b) => b[1] - a[1]);
  const colors = ["#ef1822", "#ffc857", "#5b8def", "#57b89a", "#ba83e8", "#f1844f", "#6ca6a1"];
  let chartPosition = 0;
  const pieStops = branches.map(([name, count], index) => {
    const start = chartPosition;
    chartPosition += count / reviews.length * 100;
    return colors[index % colors.length] + " " + start + "% " + chartPosition + "%";
  });
  const pieStyle = { background: pieStops.length ? "conic-gradient(" + pieStops.join(", ") + ")" : "#333943" };
  const attendeeLabel = event.date >= campusToday() ? "Tickets booked" : "Attendees";

  return <>
    <PageHero kicker="Organizer insights" title={event.title}>
      <p>{formatDate(event.date)} · {event.time} · {event.venue}</p>
    </PageHero>
    <section className="section">
      <div className="container organizer-dashboard">
        <div className="dashboard-stats">
          <article className="dashboard-stat"><span>{attendeeLabel}</span><strong>{attendeeCount}</strong></article>
          <article className="dashboard-stat"><span>Public feedback</span><strong>{reviews.length}</strong></article>
          <article className="dashboard-stat"><span>Average rating</span><strong>{average ? average.toFixed(1) + " / 5" : "—"}</strong></article>
          <article className="dashboard-stat"><span>Leading department</span><strong>{branches[0]?.[0] || "No feedback yet"}</strong></article>
        </div>

        <div className="dashboard-heading">
          <div><span className="section-kicker">Department mix</span><h2>Feedback by department</h2></div>
        </div>
        {status === "loading" ? <p className="muted" role="status">Loading insights…</p> :
          status === "failed" ? <p className="error-note" role="alert">Insights could not be loaded. <button className="small-btn" onClick={load}>Retry</button></p> :
          branches.length ? <div className="department-chart">
            <div className="department-pie" style={pieStyle} role="img" aria-label={"Department feedback percentages: " + branches.map(([name, count]) => name + " " + Math.round(count / reviews.length * 100) + "%").join(", ")} />
            <ul className="department-legend">{branches.map(([name, count], index) => <li key={name}><span className="legend-swatch" style={{ background: colors[index % colors.length] }} /><span>{name}</span><strong>{(count / reviews.length * 100).toFixed(1)}%</strong></li>)}</ul>
          </div> : <div className="empty">No department feedback has been submitted yet.</div>}

        <div className="dashboard-heading"><div><span className="section-kicker">Student voice</span><h2>Public comments</h2></div></div>
        {reviews.length > 0 ? <div className="public-reviews">{reviews.map((review) => <article className="public-review" key={review.id}>
          <div className="review-heading"><strong>{review.reviewerName} · {review.branch}</strong><span className="rating-stars">{"★".repeat(Number(review.rating))}{"☆".repeat(5 - Number(review.rating))}</span></div>
          <p>{review.comment}</p><p className="muted">{formatDate(review.createdAt.slice(0, 10))}</p>
        </article>)}</div> : status === "succeeded" ? <div className="empty">No feedback yet for this event.</div> : null}
        <Link className="btn" to="/organizer/insights">All events</Link>
        <Link className="btn" to="/organizer/dashboard">Back to organizer dashboard</Link>
      </div>
    </section>
  </>;
}

export function OrganizerInsightsIndex({ events }) {
  return <><PageHero kicker="Organizer showcase" title="All event insights"><p>Open any published event to review its attendee count, branch interest, star ratings and public comments.</p></PageHero><section className="section"><div className="container"><div className="grid event-grid">{events.map((event) => <article className="event-card insight-event-card" key={event.id}><div className={"event-visual " + (event.class || "")}>{event.icon || "🎟️"}<span className="badge">{event.category}</span></div><div className="event-body"><h3>{event.title}</h3><p className="muted">{formatDate(event.date)} · {event.venue}</p><Link className="small-btn insights-link" to={"/organizer/events/" + encodeURIComponent(event.id)}>Open organizer insights</Link></div></article>)}</div></div></section></>;
}

export function About() {
  return (
    <>
      <PageHero kicker="Our platform" title="About UTix">
        <p>
          One destination for discovering, booking and managing Chitkara
          University campus experiences.
        </p>
      </PageHero>

      <section className="section">
        <div className="container">
          <div className="panel about-wrap">
            <p>
              UTix is a campus event discovery and ticket-booking platform
              designed for the Chitkara University community.
            </p>
            <p>
              It brings technical, cultural, sports and entertainment events
              together in one convenient place. Students can discover upcoming
              events, view complete event details, check availability, book
              tickets and access their registrations from one platform.
            </p>
            <p>
              Event organizers can submit event proposals, manage attendee
              interest and communicate event information. Administrators can
              review listings and maintain an organized campus event ecosystem.
            </p>
            <p>
              Our goal is to replace scattered announcements and manual
              registrations with a simple, fast and reliable digital experience.
            </p>
            <p>
              <strong className="red">
                Discover. Book. Experience. — All with UTix.
              </strong>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

function StoredForm({ kind, title, children }) {
  const { user } = useContext(AuthContext);
  const [records, setRecords] = useState(() => {
    const saved = localStorage.getItem(kind);
    return saved ? JSON.parse(saved) : [];
  });
  const [done, setDone] = useState(false);

  function submit(event) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const newRecord = {
      ...Object.fromEntries(formData),
      ...(kind === "utixHostRequests" ? { ownerEmail: user?.email } : {}),
      ...(kind === "utixHostRequests" ? { status: "Pending review" } : {}),
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    };
    const updatedRecords = [...records, newRecord];

    setRecords(updatedRecords);
    localStorage.setItem(kind, JSON.stringify(updatedRecords));
    event.currentTarget.reset();
    setDone(true);
  }

  return (
    <section className="panel">
      <h2>{title}</h2>
      {children(submit, done)}
    </section>
  );
}

export function Contact() {
  return (
    <>
      <PageHero
        kicker="Get in touch"
        title={
          <>
            Contact <span className="red">UTix</span>
          </>
        }
      >
        <p>
          Need help with an event, booking, payment or registration? Send us a
          message.
        </p>
      </PageHero>

      <section className="section">
        <div className="container form-layout">
          <div>
            <h2 style={{ fontSize: "2.3rem" }}>We are here to help</h2>
            <p className="muted" style={{ marginTop: 10 }}>
              The UTix support team will respond to event and ticket-related
              queries.
            </p>

            <div className="grid contact-cards">
              {[
                ["✉ Email", "support@utix.in"],
                ["☎ Phone", "+91 98765 43210"],
                ["📍 Visit", "Chitkara University, Punjab"],
                ["◷ Hours", "Mon–Sat, 9 AM–6 PM"],
              ].map(([head, text]) => (
                <div className="contact-card" key={head}>
                  <h3>{head}</h3>
                  <p>{text}</p>
                </div>
              ))}
            </div>
          </div>

          <StoredForm kind="utixMessages" title="Send a message">
            {(submit, done) => (
              <form className="form" onSubmit={submit}>
                <div className="form-row">
                  <Field label="Full name" name="name" required />
                  <Field
                    label="University email"
                    name="email"
                    type="email"
                    required
                  />
                </div>
                <div className="form-row">
                  <Field label="Phone number" name="phone" type="tel" />
                  <Select
                    label="Enquiry type"
                    name="category"
                    options={[
                      "Ticket Booking",
                      "Event Information",
                      "Payment Issue",
                      "Host an Event",
                      "Other",
                    ]}
                  />
                </div>
                <Field label="Subject" name="subject" required />
                <Field label="Message" name="message" textarea required />
                <button className="btn primary">Send Message</button>
                {done && (
                  <p className="status show">
                    Your message has been sent successfully.
                  </p>
                )}
              </form>
            )}
          </StoredForm>
        </div>
      </section>
    </>
  );
}

function Field({ label, textarea, ...props }) {
  return (
    <div className="field">
      <label htmlFor={props.name}>{label}</label>
      {textarea ? (
        <textarea id={props.name} {...props} />
      ) : (
        <input id={props.name} {...props} />
      )}
    </div>
  );
}

function Select({ label, name, options }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <select id={name} name={name} required>
        <option value="">Select</option>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </div>
  );
}

export function Host() {
  const { user } = useContext(AuthContext);
  const [submission, setSubmission] = useState({ state: "idle", message: "" });
  async function submitProposal(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setSubmission({ state: "loading", message: "Saving your proposal to the UTix database…" });
    const fields = Object.fromEntries(new FormData(form));
    fields.ownerEmail = user.email;
    try {
      const response = await fetch(`${API_BASE}/proposals`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8", Accept: "application/json" },
        body: new URLSearchParams(fields),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The proposal could not be saved.");
      form.reset();
      setSubmission({ state: "success", message: `Proposal #${result.id} is saved as pending review in the backend database.` });
    } catch (error) {
      setSubmission({ state: "error", message: `${error.message} Start the UTix API and try again.` });
    }
  }
  return (
    <>
      <PageHero kicker="For organizers" title="Host an Event">
        <p>
          Submit a proposal and track its review status in your organizer
          dashboard.
        </p>
      </PageHero>

      <section className="section">
        <div className="container form-layout">
          <div>
            <h2 style={{ fontSize: "2.4rem" }}>
              Turn your plan into a campus experience
            </h2>
            <div className="feature-list">
              {[
                "Provide accurate event information and organizer details.",
                "UTix administrators review your proposal.",
                "Approved events become visible to students.",
              ].map((text, index) => (
                <div className="feature-item" key={text}>
                  <span>{index + 1}</span>
                  <p>{text}</p>
                </div>
              ))}
            </div>
          </div>

          <section className="panel">
              <form className="form" onSubmit={submitProposal}>
                <div className="form-row">
                  <Field label="Event title" name="title" required />
                  <Select
                    label="Category"
                    name="category"
                    options={["Technical", "Cultural", "Sports", "Workshops"]}
                  />
                </div>
                <div className="form-row">
                  <Field label="Date" name="date" type="date" required />
                  <Field label="Time" name="time" type="time" required />
                </div>
                <Field label="Venue" name="venue" required />
                <div className="form-row">
                  <Field label="Organizer name" name="organizer" required />
                <Field label="Email" name="email" type="email" defaultValue={user.email} readOnly required />
                </div>
                <Field
                  label="Description"
                  name="description"
                  textarea
                  required
                />
                <button className="btn primary">Submit Proposal</button>
                {submission.message && <p className="status show" role={submission.state === "error" ? "alert" : "status"}>{submission.message}</p>}
                {submission.state === "error" && <button type="button" className="small-btn secondary-btn" onClick={(event) => event.currentTarget.form.requestSubmit()}>Retry</button>}
              </form>
          </section>
        </div>
      </section>
    </>
  );
}

export function OrganizerDashboard() {
  const { user } = useContext(AuthContext);
  const tickets = useSelector((state) => state.tickets);
  const [proposals, setProposals] = useState([]);
  const [proposalLoad, setProposalLoad] = useState("loading");
  async function loadProposals() {
    setProposalLoad("loading");
    try {
      const response = await fetch(`${API_BASE}/proposals?email=${encodeURIComponent(user.email)}`, { headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error("Proposal records could not be loaded.");
      const records = await response.json();
      setProposals(records.map((proposal) => ({ ...proposal, status: proposal.status === "APPROVED" ? "Approved" : proposal.status === "REJECTED" ? "Rejected" : "Pending review" })));
      setProposalLoad("succeeded");
    } catch {
      setProposalLoad("failed");
    }
  }
  useEffect(() => { loadProposals(); }, [user.email]);
  const mine = proposals;
  const pendingCount = mine.filter(
    (proposal) => proposal.status === "Pending review",
  ).length;
  const approvedCount = mine.filter(
    (proposal) => proposal.status === "Approved",
  ).length;

  async function changeProposal(proposal, method, values = {}) {
    try {
      const response = await fetch(`${API_BASE}/proposals/${proposal.id}`, {
        method,
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8", Accept: "application/json" },
        body: new URLSearchParams({ ownerEmail: user.email, ...values }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Proposal update failed.");
      await loadProposals();
    } catch (error) {
      window.alert(error.message);
    }
  }
  function editProposal(proposal) {
    const title = window.prompt("Event title", proposal.title);
    if (title === null || !title.trim()) return;
    const description = window.prompt("Event description", proposal.description);
    if (description === null) return;
    changeProposal(proposal, "PUT", {
      title: title.trim(), description, category: proposal.category,
      date: proposal.date, time: proposal.time, venue: proposal.venue,
      organizer: proposal.organizer,
    });
  }


  return (
    <>
      <PageHero kicker="Organizer workspace" title="Your dashboard">
        <p>
          Welcome, {user.name}. Create event proposals and keep track of their
          review status here.
        </p>
      </PageHero>

      <section className="section">
        <div className="container organizer-dashboard">
          <div className="dashboard-heading">
            <div>
              <span className="section-kicker">Overview</span>
              <h2>Your events at a glance</h2>
            </div>
            <Link className="btn primary" to="/host">
              + Create event proposal
            </Link>
            <Link className="btn" to="/organizer/insights">
              Browse all event insights
            </Link>
          </div>

          <div className="dashboard-stats">
            <article className="dashboard-stat">
              <span>Total proposals</span>
              <strong>{mine.length}</strong>
            </article>
            <article className="dashboard-stat">
              <span>Pending review</span>
              <strong>{pendingCount}</strong>
            </article>
            <article className="dashboard-stat">
              <span>Approved</span>
              <strong>{approvedCount}</strong>
            </article>
          </div>

          <div className="dashboard-heading proposal-heading">
            <div>
              <span className="section-kicker">Event management</span>
              <h2>Your proposals</h2>
            </div>
          </div>

          {proposalLoad === "loading" ? <p className="muted" role="status">Loading proposals from the backend database…</p> : proposalLoad === "failed" ? <div className="empty" role="alert">Could not load proposals. <button className="small-btn" onClick={loadProposals}>Retry</button></div> : mine.length ? (
            <div className="proposal-list">
              {mine.map((proposal) => (
                <article className="proposal-card" key={proposal.id}>
                  <div className="proposal-main">
                    <span className="proposal-category">
                      {proposal.category} · {proposal.source === "CONSOLE" ? "Console" : "Website"}
                    </span>
                    <h3>{proposal.title}</h3>
                    <p className="muted">
                      {proposal.date} · {proposal.time} · {proposal.venue}
                    </p>
                    <p className="muted">{proposal.description}</p>
                    {proposal.status === "Approved" && <div className="muted"><strong>Attendees:</strong> {tickets.filter((ticket) => ticket.id === proposal.eventId).map((ticket) => ticket.attendeeName || ticket.bookingId).join(", ") || "No bookings yet"}</div>}
                    {proposal.status === "Approved" && <Link className="small-btn insights-link" to={"/organizer/events/" + encodeURIComponent(proposal.eventId)}>View event feedback and insights</Link>}
                  </div>
                  <div className="proposal-actions">
                    <span
                      className={`proposal-status ${proposal.status === "Approved" ? "approved" : "pending"}`}
                    >
                      {proposal.status || "Pending review"}
                    </span>
                    {proposal.status !== "Approved" && proposal.source === "WEB" && <>
                      <button className="small-btn secondary-btn" onClick={() => editProposal(proposal)}>Edit</button>
                      <button className="small-btn secondary-btn" onClick={() => { if (window.confirm("Remove this pending or rejected proposal?")) changeProposal(proposal, "DELETE"); }}>Remove</button>
                    </>}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty">
              <h3>No proposals yet</h3>
              <p>Start by sharing your next campus event with students.</p>
              <Link className="btn primary dashboard-empty-action" to="/host">
                Create your first proposal
              </Link>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export function AnalyticsDashboard({ events, tickets }) {
  const revenue = tickets.reduce((sum, ticket) => sum + Number(ticket.price || 0), 0);
  const ranked = [...events].map((event) => ({ ...event, bookings: tickets.filter((ticket) => ticket.id === event.id).length })).sort((a, b) => b.bookings - a.bookings);
  return <><PageHero kicker="Analytics" title="Event performance"><p>Booking and revenue totals calculated from UTix ticket records saved in this browser.</p></PageHero><section className="section"><div className="container organizer-dashboard"><div className="dashboard-stats"><article className="dashboard-stat"><span>Total bookings</span><strong>{tickets.length}</strong></article><article className="dashboard-stat"><span>Events</span><strong>{events.length}</strong></article><article className="dashboard-stat"><span>Recorded revenue</span><strong>₹{revenue}</strong></article></div><div className="proposal-list">{ranked.map((event) => <article className="proposal-card" key={event.id}><div className="proposal-main"><h3>{event.title}</h3><p className="muted">{event.category} · {event.date}</p></div><div className="proposal-actions"><strong>{event.bookings} bookings</strong><strong>₹{tickets.filter((ticket) => ticket.id === event.id).reduce((sum, ticket) => sum + Number(ticket.price || 0), 0)} revenue</strong></div></article>)}</div><Link className="btn" to="/organizer/dashboard" style={{ marginTop: 22 }}>Back to organizer dashboard</Link></div></section></>;
}

async function hashPassword(password) {
  const bytes = new TextEncoder().encode(password);
  const digest = await window.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

function Auth({ signup }) {
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  const { signIn } = useContext(AuthContext);

  async function submit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const email = data.email.trim().toLowerCase();

    if (!email.endsWith("@chitkara.edu.in")) {
      setMessage("Use your Chitkara email address ending in @chitkara.edu.in.");
      return;
    }

    let accounts = [];
    try {
      accounts = JSON.parse(localStorage.getItem("utixAccounts")) || [];
    } catch {
      accounts = [];
    }

    if (signup) {
      if (data.password !== data.confirmPassword) {
        setMessage("Passwords do not match.");
        return;
      }
      if (accounts.some((account) => account.email === email)) {
        setMessage(
          "An account with this email already exists. Please sign in.",
        );
        return;
      }

      accounts.push({
        email,
        passwordHash: await hashPassword(data.password),
        name: data.fullName.trim(),
      });
      localStorage.setItem("utixAccounts", JSON.stringify(accounts));
      setMessage("Account created. Redirecting you to sign in…");
      window.setTimeout(() => navigate("/login", { replace: true }), 700);
      return;
    }

    const passwordHash = await hashPassword(data.password);
    const account = accounts.find(
      (savedAccount) =>
        savedAccount.email === email &&
        savedAccount.passwordHash === passwordHash,
    );
    if (!account) {
      setMessage(
        "Email or password is incorrect. Create an account first if you are new.",
      );
      return;
    }

    signIn({ name: account.name, email: account.email });
    setMessage("Sign-in successful. Redirecting…");
    window.setTimeout(() => navigate("/tickets", { replace: true }), 700);
  }

  return (
    <section className="auth-page">
      <section className="panel auth-box">
        <span className="section-kicker">
          {signup ? "Join UTix" : "Welcome back"}
        </span>
        <h1>
          {signup ? (
            "Create your account"
          ) : (
            <>
              Login to <span className="red">UTix</span>
            </>
          )}
        </h1>
        <p>
          {signup
            ? "Register and never miss a campus event."
            : "Access your bookings and registrations."}
        </p>

        <form className="form" onSubmit={submit}>
          {signup && <Field label="Full name" name="fullName" required />}

          <Field
            label="University email"
            name="email"
            type="email"
            placeholder="name@chitkara.edu.in"
            pattern=".+@chitkara\.edu\.in"
            title="Enter an email address ending in @chitkara.edu.in"
            required
          />

          <div className="field">
            <label htmlFor="password">Password</label>
            <div className="password-wrap">
              <input
                id="password"
                name="password"
                type={show ? "text" : "password"}
                minLength="6"
                required
              />
              <button
                className="password-toggle"
                type="button"
                onClick={() => setShow(!show)}
              >
                {show ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {signup && (
            <Field
              label="Confirm password"
              name="confirmPassword"
              type="password"
              minLength="6"
              required
            />
          )}

          <button className="btn primary">
            {signup ? "Create Account" : "Login"}
          </button>

          {message && (
            <p className="status show" role="status">
              {message}
            </p>
          )}

          <p className="center-note">
            {signup ? (
              <>
                Already registered? <Link to="/login">Log in</Link>
              </>
            ) : (
              <>
                Do not have an account? <Link to="/signup">Create account</Link>
              </>
            )}
          </p>
        </form>
      </section>
    </section>
  );
}

function OrganizerAuth({ signup }) {
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  const { signIn } = useContext(AuthContext);

  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const email = data.email.trim().toLowerCase();

    if (!email.endsWith("@chitkara.edu.in")) {
      setMessage("Use your Chitkara email address ending in @chitkara.edu.in.");
      return;
    }

    let accounts = [];
    try {
      accounts = JSON.parse(localStorage.getItem("utixOrganizerAccounts")) || [];
    } catch {
      accounts = [];
    }

    if (signup) {
      if (data.password !== data.confirmPassword) {
        setMessage("Passwords do not match.");
        return;
      }
      if (accounts.some((account) => account.email === email)) {
        setMessage("An organizer account already exists for this email.");
        return;
      }

      accounts.push({
        email,
        name: data.fullName.trim(),
        organization: data.organization.trim(),
        passwordHash: await hashPassword(data.password),
      });
      localStorage.setItem("utixOrganizerAccounts", JSON.stringify(accounts));
      setMessage("Organizer account created. Sending you to organizer sign in…");
      window.setTimeout(
        () => navigate("/organizer/login", { replace: true }),
        700,
      );
      return;
    }

    const passwordHash = await hashPassword(data.password);
    const account = accounts.find(
      (savedAccount) =>
        savedAccount.email === email &&
        savedAccount.passwordHash === passwordHash,
    );
    if (!account) {
      setMessage("Organizer email or password is incorrect.");
      return;
    }

    signIn(
      {
        email: account.email,
        name: account.name,
        organization: account.organization,
      },
      "organizer",
    );
    navigate("/organizer/dashboard", { replace: true });
  }

  return (
    <section className="auth-page">
      <section className="panel auth-box">
        <span className="section-kicker">Organizer portal</span>
        <h1>{signup ? "Create an organizer account" : "Organizer sign in"}</h1>
        <p>
          {signup
            ? "Set up a separate account to submit and manage campus event proposals."
            : "Sign in to manage your event proposals."}
        </p>
        <form className="form" onSubmit={submit}>
          {signup && (
            <>
              <Field label="Your name" name="fullName" required />
              <Field label="Club or organization" name="organization" required />
            </>
          )}
          <Field
            label="Chitkara email"
            name="email"
            type="email"
            placeholder="organizer@chitkara.edu.in"
            pattern=".+@chitkara\.edu\.in"
            title="Enter an email address ending in @chitkara.edu.in"
            required
          />
          <Field
            label="Password"
            name="password"
            type="password"
            minLength="6"
            required
          />
          {signup && (
            <Field
              label="Confirm password"
              name="confirmPassword"
              type="password"
              minLength="6"
              required
            />
          )}
          <button className="btn primary">
            {signup ? "Create organizer account" : "Sign in as organizer"}
          </button>
          {message && (
            <p className="status show" role="status">
              {message}
            </p>
          )}
          <p className="center-note">
            {signup ? (
              <>Already registered? <Link to="/organizer/login">Sign in</Link></>
            ) : (
              <>New organizer? <Link to="/organizer/signup">Create an account</Link></>
            )}
          </p>
          <p className="center-note">
            Looking for student access? <Link to="/login">Student sign in</Link>
          </p>
        </form>
      </section>
    </section>
  );
}

export function Login({ admin = false }) {
  return <Auth admin={admin} />;
}

export function Signup() {
  return <Auth signup />;
}

export function OrganizerLogin() {
  return <OrganizerAuth />;
}

export function OrganizerSignup() {
  return <OrganizerAuth signup />;
}

export function Tickets({ tickets, cancel, loadStatus = "succeeded", onRetry }) {
  return (
    <>
      <PageHero kicker="Your bookings" title="My Tickets">
        <p>
          Your bookings are saved in the UTix MySQL bookings table.
        </p>
      </PageHero>

      <section className="section">
        <div className="container">
          {loadStatus === "loading" && <p className="muted" role="status">Loading your tickets from the database…</p>}
          {loadStatus === "failed" && <p className="error-note" role="alert">Tickets could not be loaded from the database. <button className="small-btn" onClick={onRetry}>Retry</button></p>}
          <div className="ticket-list">
            {loadStatus === "loading" ? null : tickets.length ? (
              tickets.map((ticket) => (
                <article className="ticket-card" key={ticket.bookingId}>
                  <div className="ticket-date">
                    {formatDate(ticket.date).replace(" ", "\n")}
                  </div>
                  <div>
                    <h3>{ticket.title}</h3>
                    <p className="muted">
                      {ticket.time} • {ticket.venue}
                    </p>
                    <p style={{ fontSize: ".75rem", color: "#ff767c" }}>
                      Booking ID: {ticket.bookingId}
                    </p>
                  </div>
                  <button
                    className="small-btn"
                    onClick={() => cancel(ticket)}
                  >
                    Cancel
                  </button>
                </article>
              ))
            ) : (
              <div className="empty">
                <h3>No tickets yet</h3>
                <p>Book an event and it will appear here.</p>
                <Link
                  className="btn primary"
                  style={{ marginTop: 18 }}
                  to="/events"
                >
                  Explore Events
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

export function NotFound() {
  return (
    <section className="section">
      <div className="container">
        <div className="empty">
          <h1>404</h1>
          <p>This page could not be found.</p>
          <Link className="btn primary" to="/">
            Back home
          </Link>
        </div>
      </div>
    </section>
  );
}
