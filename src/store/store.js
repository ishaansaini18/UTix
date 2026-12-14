import {
  configureStore,
  createAsyncThunk,
  createSlice,
} from "@reduxjs/toolkit";

export const loadEvents = createAsyncThunk("events/loadEvents", async () => {
  const endpoint = import.meta.env.VITE_UTIX_API_URL || "/events.json";
  const response = await fetch(endpoint, { headers: { Accept: "application/json" } });
  if (!response.ok) {
    throw new Error("The event list could not be loaded.");
  }
  return response.json();
});

const eventsSlice = createSlice({
  name: "events",
  initialState: { items: [], status: "idle", error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadEvents.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(loadEvents.fulfilled, (state, action) => {
        state.items = action.payload;
        state.status = "succeeded";
      })
      .addCase(loadEvents.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.error.message;
      });
  },
});

function readSavedTickets() {
  try {
    return JSON.parse(localStorage.getItem("utixTickets")) || [];
  } catch {
    return [];
  }
}

const ticketsSlice = createSlice({
  name: "tickets",
  initialState: readSavedTickets(),
  reducers: {
    addTicket: (state, action) => {
      state.push(action.payload);
    },
    removeTicket: (state, action) =>
      state.filter((ticket) => ticket.id !== action.payload),
    setTickets: (_state, action) => action.payload,
  },
});

function readSavedWishlist() {
  try {
    return JSON.parse(localStorage.getItem("utixWishlist")) || [];
  } catch {
    return [];
  }
}

const wishlistSlice = createSlice({
  name: "wishlist",
  initialState: readSavedWishlist(),
  reducers: {
    toggleWishlist: (state, action) => {
      const index = state.indexOf(action.payload);
      if (index >= 0) state.splice(index, 1);
      else state.push(action.payload);
    },
  },
});

export const { addTicket, removeTicket, setTickets } = ticketsSlice.actions;
export const { toggleWishlist } = wishlistSlice.actions;
export const store = configureStore({
  reducer: {
    events: eventsSlice.reducer,
    tickets: ticketsSlice.reducer,
    wishlist: wishlistSlice.reducer,
  },
});

store.subscribe(() => {
  const state = store.getState();
  localStorage.setItem("utixTickets", JSON.stringify(state.tickets));
  localStorage.setItem("utixWishlist", JSON.stringify(state.wishlist));
});
