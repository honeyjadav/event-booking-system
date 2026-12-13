import { useCallback, useEffect, useState } from "react";
import { addSeats, createEvent, deleteEvent, searchEvents, updateEvent } from "../api/events";
import { parseApiError } from "../api/errors";
import { useToast } from "../context/ToastContext";
import { formatDate, formatPrice } from "../utils/format";
import Modal from "../components/Modal";
import Field from "../components/Field";
import EventForm from "../components/EventForm";

function SeatsForm({ event, onSubmit }) {
  const [seats, setSeats] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await onSubmit(seats === "" ? undefined : Number(seats));
    } catch (err) {
      setError(parseApiError(err).fieldErrors.seats || parseApiError(err).message);
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      <p className="text-sm text-slate-500">Currently {event.seatsAvailable} seats available.</p>
      <Field label="Seats to add" type="number" min="1" value={seats} onChange={(e) => setSeats(e.target.value)} error={error} />
      <button disabled={loading} className="w-full rounded-lg bg-indigo-600 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
        {loading ? "Adding..." : "Add seats"}
      </button>
    </form>
  );
}

export default function AdminPage() {
  const toast = useToast();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null); // { type: "form" | "seats", event? }

  const load = useCallback(async () => {
    setError("");
    try {
      setEvents(await searchEvents({})); // the API lists upcoming events
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const close = () => setModal(null);

  const saveEvent = async (payload) => {
    if (modal.event) await updateEvent(modal.event.id, payload);
    else await createEvent(payload);
    toast(modal.event ? "Event updated" : "Event created");
    close();
    load();
  };

  const saveSeats = async (seats) => {
    await addSeats(modal.event.id, seats);
    toast("Seats added");
    close();
    load();
  };

  const remove = async (event) => {
    if (!window.confirm(`Delete "${event.name}"? This cannot be undone.`)) return;
    try {
      await deleteEvent(event.id);
      toast("Event deleted");
      load();
    } catch (err) {
      toast(parseApiError(err).message, "error"); // e.g. the event still has confirmed bookings
    }
  };

  const btn = "rounded-lg px-2.5 py-1 text-xs font-semibold";

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Manage events</h1>
        <button onClick={() => setModal({ type: "form" })} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
          + New event
        </button>
      </div>

      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {loading && <p className="text-slate-500">Loading...</p>}

      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              {["Code", "Name", "Date", "Price", "Seats", ""].map((h) => (
                <th key={h} className="px-4 py-3 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id} className="border-t border-slate-100">
                <td className="px-4 py-3 font-mono text-xs">{e.code}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{e.name}</td>
                <td className="px-4 py-3 text-slate-600">{formatDate(e.date)}</td>
                <td className="px-4 py-3">{formatPrice(e.price)}</td>
                <td className="px-4 py-3">{e.seatsAvailable}</td>
                <td className="flex gap-2 px-4 py-3">
                  <button onClick={() => setModal({ type: "form", event: e })} className={`${btn} bg-indigo-50 text-indigo-700`}>Edit</button>
                  <button onClick={() => setModal({ type: "seats", event: e })} className={`${btn} bg-emerald-50 text-emerald-700`}>+ Seats</button>
                  <button onClick={() => remove(e)} className={`${btn} bg-red-50 text-red-600`}>Delete</button>
                </td>
              </tr>
            ))}
            {!loading && events.length === 0 && (
              <tr><td colSpan="6" className="px-4 py-8 text-center text-slate-500">No upcoming events yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {modal?.type === "form" && (
        <Modal title={modal.event ? "Edit event" : "New event"} onClose={close}>
          <EventForm event={modal.event} onSubmit={saveEvent} />
        </Modal>
      )}
      {modal?.type === "seats" && (
        <Modal title={`Add seats: ${modal.event.name}`} onClose={close}>
          <SeatsForm event={modal.event} onSubmit={saveSeats} />
        </Modal>
      )}
    </>
  );
}