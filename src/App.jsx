import { useContext, useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AuthContext } from "./context/AuthContext";
import { loadEvents, removeTicket, addTicket, setTickets, toggleWishlist as toggleWishlistAction } from "./store/store";
import { Layout } from "./components/Layout";
import {
  About,
  Contact,
  EventDetails,
 Events,
  Home,
  Host,
  Login,
  NotFound,
  OrganizerDashboard,
  OrganizerEventInsights,
  OrganizerInsightsIndex,
  OrganizerLogin,
  OrganizerSignup,
  AnalyticsDashboard,
  Signup,
  Tickets,
  WishlistPage,
} from "./pages/Pages";

const API_BASE = import.meta.env.VITE_UTIX_API_BASE_URL || "http://127.0.0.1:8765/api";

function ProtectedRoute({ children }) {
  const { user } = useContext(AuthContext);
  return user?.role === "student" ? children : <Navigate to="/login" replace />;
}

function OrganizerRoute({ children }) {
  const { user } = useContext(AuthContext);
  return user?.role === "organizer" ? (
    children
  ) : (
    <Navigate to="/organizer/login" replace />
  );
}

export default function App() {
  const dispatch = useDispatch();
  const events = useSelector((state) => state.events.items);
  const status = useSelector((state) => state.events.status);
  const tickets = useSelector((state) => state.tickets);
  const wishlist = useSelector((state) => state.wishlist);
  const { user, logout } = useContext(AuthContext);
  const [bookingLoad, setBookingLoad] = useState("idle");
  const [bookingReload, setBookingReload] = useState(0);

  useEffect(() => {
    dispatch(loadEvents());
  }, [dispatch]);

  useEffect(() => {
    if (user?.role !== "student") {
      dispatch(setTickets([]));
      setBookingLoad("idle");
      return;
    }
    let current = true;
    setBookingLoad("loading");
    fetch(API_BASE + "/bookings?email=" + encodeURIComponent(user.email), { headers: { Accept: "application/json" } })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Tickets could not be loaded.");
        if (current) {
          dispatch(setTickets(data));
          setBookingLoad("succeeded");
        }
      })
      .catch(() => {
        if (current) {
          dispatch(setTickets([]));
          setBookingLoad("failed");
        }
      });
    return () => { current = false; };
  }, [dispatch, user?.email, user?.role, bookingReload]);

  async function book(event) {
    if (user?.role !== "student") {
      window.alert(
        "Please sign in with your student Chitkara account to book a ticket.",
      );
      return;
    }

    try {
      const response = await fetch(API_BASE + "/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
        body: new URLSearchParams({ eventId: event.id, studentEmail: user.email, studentName: user.name }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The booking could not be saved.");
      dispatch(addTicket({ ...event, attendeeName: user.name, attendeeEmail: user.email, bookingId: result.bookingId, bookingRowId: result.bookingRowId }));
      window.alert(`Ticket booked for ${event.title}!`);
    } catch (error) {
      window.alert(error.message || "The booking could not be saved. Please try again.");
    }
  }

  async function cancel(ticket) {
    if (!window.confirm("Cancel this ticket?")) return;
    try {
      const response = await fetch(API_BASE + "/bookings/" + ticket.bookingRowId + "?email=" + encodeURIComponent(user.email), { method: "DELETE", headers: { Accept: "application/json" } });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "This ticket could not be cancelled.");
      dispatch(removeTicket(ticket.id));
    } catch (error) {
      window.alert(error.message || "This ticket could not be cancelled. Please try again.");
    }
  }

  function toggleWishlist(eventId) {
    dispatch(toggleWishlistAction(eventId));
  }

  return (
    <Layout events={events} user={user} onLogout={logout}>
      <Routes>
        <Route path="/" element={<Home events={events} book={book} wishlist={wishlist} onWishlistToggle={toggleWishlist} />} />
        <Route
          path="/events"
          element={<Events events={events} book={book} loadStatus={status} wishlist={wishlist} onWishlistToggle={toggleWishlist} />}
        />
        <Route
          path="/events/:eventId"
          element={<EventDetails events={events} book={book} wishlist={wishlist} onWishlistToggle={toggleWishlist} />}
        />
        <Route path="/wishlist" element={<WishlistPage events={events} wishlist={wishlist} onWishlistToggle={toggleWishlist} />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/organizer/login" element={<OrganizerLogin />} />
        <Route path="/organizer/signup" element={<OrganizerSignup />} />
        <Route path="/analytics" element={<OrganizerRoute><AnalyticsDashboard events={events} tickets={tickets} /></OrganizerRoute>} />
        <Route
          path="/organizer/dashboard"
          element={
            <OrganizerRoute>
              <OrganizerDashboard />
            </OrganizerRoute>
          }
        />
        <Route path="/organizer/events/:eventId" element={<OrganizerRoute><OrganizerEventInsights events={events} /></OrganizerRoute>} />
        <Route path="/organizer/insights" element={<OrganizerRoute><OrganizerInsightsIndex events={events} /></OrganizerRoute>} />
        <Route
          path="/host"
          element={
            <OrganizerRoute>
              <Host />
            </OrganizerRoute>
          }
        />
        <Route
          path="/tickets"
          element={
            <ProtectedRoute>
              <Tickets tickets={tickets} cancel={cancel} loadStatus={bookingLoad} onRetry={() => setBookingReload((value) => value + 1)} />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {status === "loading" && (
        <p className="loading-note" role="status">
          Loading events…
        </p>
      )}
      {status === "failed" && (
        <p className="error-note" role="alert">
          Event listings could not be loaded. {" "}
          <button className="small-btn" onClick={() => dispatch(loadEvents())}>Retry</button>
        </p>
      )}
      {status === "succeeded" && events.length === 0 && <p className="loading-note">No events are available yet.</p>}
    </Layout>
  );
}
