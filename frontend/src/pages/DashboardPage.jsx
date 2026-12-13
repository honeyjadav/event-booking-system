import { useEffect, useState } from "react";
import { searchEvents } from "../api/events";
import { parseApiError } from "../api/errors";
import EventCard from "../components/EventCard";
import EventFilters from "../components/EventFilters";
import BookModal from "../components/BookModal";
import { useToast } from "../context/useToast";


const EMPTY = { name: "", venue: "", category: "", from: "", to: "", minPrice: "", maxPrice: "" };

export default function DashboardPage() {
  const [form, setForm] = useState(EMPTY); // what is typed
  const [applied, setApplied] = useState(EMPTY); // what was searched
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const toast = useToast();

  useEffect(() => {
    let active = true;
    const params = Object.fromEntries(Object.entries(applied).filter(([, value]) => value !== ""));

    searchEvents(params)
      .then((results) => {
        if (active) {
          setEvents(results);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          const { message, fieldErrors } = parseApiError(err);
          setError(Object.values(fieldErrors)[0] || message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [applied, refreshKey]);

  return (
    <>
      <header className="page-heading">
        <div>
          <span className="eyebrow"><span className="eyebrow-dot" /> Curated for your next memory</span>
          <h1 className="page-title">Go where the moment is.</h1>
          <p className="page-description">Find live shows, new ideas and unforgettable days. Your next favourite event is closer than you think.</p>
        </div>
        <div className="heading-count"><strong>{events.length}</strong> events to explore</div>
      </header>
      <EventFilters
        values={form}
        onChange={setForm}
        onSubmit={(e) => {
          e.preventDefault();
          setLoading(true);
          setApplied({ ...form });
          setRefreshKey((key) => key + 1);
        }}
        onReset={() => {
          setForm(EMPTY);
          setLoading(true);
          setApplied(EMPTY);
          setRefreshKey((key) => key + 1);
        }}
      />

      <div className="section-row">
        <h2 className="section-title">Coming up</h2>
        <span className="section-note">The good stuff, sorted by date</span>
      </div>

      {error && <p role="alert" className="error-state">{error}</p>}
      {loading && <p className="loading-state">Finding events for you…</p>}
      {!loading && !error && events.length === 0 && (
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">⌕</span>
          <h2>No events found</h2>
          <p>Try adjusting your filters and discover what else is happening.</p>
        </div>
      )}

      <div className="event-grid">
        {events.map((event) => (
          <EventCard key={event.id} event={event} onBook={(e) => setSelected(e)} />
        ))}
      </div>
      {selected && (
        <BookModal
          event={selected}
          onClose={() => setSelected(null)}
          onBooked={(count) => {
            setSelected(null);
            toast(`Booked ${count} ticket${count > 1 ? "s" : ""}!`);
            setLoading(true);
            setRefreshKey((key) => key + 1);
          }}
        />
      )}
    </>
  );
}