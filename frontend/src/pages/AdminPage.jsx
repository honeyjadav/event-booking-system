import { useEffect, useState } from "react";
import { addSeats, createEvent, deleteEvent, searchEvents, updateEvent } from "../api/events";
import { parseApiError } from "../api/errors";
import { useToast } from "../context/useToast";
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
      <p className="booking-meta">Currently {event.seatsAvailable} seats available.</p>
      <Field label="Seats to add" type="number" min="1" value={seats} onChange={(e) => setSeats(e.target.value)} error={error} />
      <button disabled={loading} className="button-primary w-full">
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
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    searchEvents({})
      .then((results) => {
        if (active) {
          setEvents(results);
          setError("");
        }
      })
      .catch((err) => {
        if (active) setError(parseApiError(err).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const close = () => setModal(null);

  const saveEvent = async (payload) => {
    if (modal.event) await updateEvent(modal.event.id, payload);
    else await createEvent(payload);
    toast(modal.event ? "Event updated" : "Event created");
    close();
    setRefreshKey((key) => key + 1);
  };

  const saveSeats = async (seats) => {
    await addSeats(modal.event.id, seats);
    toast("Seats added");
    close();
    setRefreshKey((key) => key + 1);
  };

  const remove = async (event) => {
    if (!window.confirm(`Delete "${event.name}"? This cannot be undone.`)) return;
    try {
      await deleteEvent(event.id);
      toast("Event deleted");
      setRefreshKey((key) => key + 1);
    } catch (err) {
      toast(parseApiError(err).message, "error"); // e.g. the event still has confirmed bookings
    }
  };

  const totalSeats = events.reduce((total, event) => total + event.seatsAvailable, 0);

  return (
    <>
      <header className="page-heading">
        <div>
          <span className="eyebrow"><span className="eyebrow-dot" /> Your venue, your rules</span>
          <h1 className="page-title">Event studio</h1>
          <p className="page-description">Create, update and keep an eye on the events your guests are looking forward to.</p>
        </div>
        <button onClick={() => setModal({ type: "form" })} className="button-primary">
          <span aria-hidden="true">＋</span> Create event
        </button>
      </header>

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-label">Upcoming events</span>
          <strong className="stat-value">{events.length}</strong>
          <span className="stat-footnote">Currently listed</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Seats available</span>
          <strong className="stat-value">{totalSeats.toLocaleString("en-IN")}</strong>
          <span className="stat-footnote">Across upcoming events</span>
        </div>
        <div className="stat-card stat-card-accent">
          <span className="stat-label">Management tip</span>
          <strong className="stat-tip">Keep the energy going</strong>
          <span className="stat-footnote">Add seats to popular events anytime</span>
        </div>
      </div>

      {error && <p role="alert" className="error-state">{error}</p>}
      {loading && <p className="loading-state">Loading your events…</p>}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              {["Code", "Event", "Date", "Price", "Seats", "Actions"].map((heading) => (
                <th key={heading}>{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id}>
                <td className="font-mono text-xs">{e.code}</td>
                <td className="table-event-name">{e.name}</td>
                <td>{formatDate(e.date)}</td>
                <td>{formatPrice(e.price)}</td>
                <td>{e.seatsAvailable.toLocaleString("en-IN")}</td>
                <td>
                  <div className="table-actions">
                    <button onClick={() => setModal({ type: "form", event: e })} className="table-action">Edit</button>
                    <button onClick={() => setModal({ type: "seats", event: e })} className="table-action">＋ Seats</button>
                    <button onClick={() => remove(e)} className="table-action">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && events.length === 0 && (
              <tr><td colSpan="6" className="px-4 py-8 text-center">No upcoming events yet. Create your first event to get started.</td></tr>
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