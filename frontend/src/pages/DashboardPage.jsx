import { useCallback, useEffect, useState } from "react";
import { searchEvents } from "../api/events";
import { parseApiError } from "../api/errors";
import EventCard from "../components/EventCard";
import EventFilters from "../components/EventFilters";
import BookModal from "../components/BookModal";
import { useToast } from "../context/ToastContext";


const EMPTY = { name: "", venue: "", category: "", from: "", to: "", minPrice: "", maxPrice: "" };

export default function DashboardPage() {
  const [form, setForm] = useState(EMPTY); // what is typed
  const [applied, setApplied] = useState(EMPTY); // what was searched
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
    const toast = useToast();
const [selected, setSelected] = useState(null);
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = Object.fromEntries(Object.entries(applied).filter(([, v]) => v !== ""));
      setEvents(await searchEvents(params));
    } catch (err) {
      const { message, fieldErrors } = parseApiError(err);
      setError(Object.values(fieldErrors)[0] || message);
    } finally {
      setLoading(false);
    }
  }, [applied]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold text-slate-900">Upcoming events</h1>
      <EventFilters
        values={form}
        onChange={setForm}
        onSubmit={(e) => {
          e.preventDefault();
          setApplied(form);
        }}
        onReset={() => {
          setForm(EMPTY);
          setApplied(EMPTY);
        }}
      />

      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {loading && <p className="text-slate-500">Loading events...</p>}
      {!loading && !error && events.length === 0 && (
        <p className="rounded-2xl bg-white p-8 text-center text-slate-500 ring-1 ring-slate-200">
          No events found. Try different filters.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((event) => (
          <EventCard key={event.id} event={event} onBook={(e) => setSelected(e)} />
        ))}
      </div>
      {selected && (
  <BookModal
    event={selected}
    onClose={() => setSelected(null)}
    onBooked={(n) => {
      setSelected(null);
      toast(`Booked ${n} ticket${n > 1 ? "s" : ""}!`);
      load(); // refresh the seat counts
    }}
  />
)}
    </>
  );
}