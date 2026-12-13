import { useState } from "react";
import Modal from "./Modal";
import { bookEvent } from "../api/events";
import { parseApiError } from "../api/errors";
import { formatDate, formatPrice } from "../utils/format";

export default function BookModal({ event, onClose, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const confirm = async () => {
    setLoading(true);
    setError("");
    try {
      await bookEvent(event.id, tickets);
      onBooked(tickets);
    } catch (err) {
      setError(parseApiError(err).message);
      setLoading(false);
    }
  };

  const stepper = "h-9 w-9 rounded-lg border border-slate-300 text-lg font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40";

  return (
    <Modal title={`Book ${event.name}`} onClose={onClose}>
      <p className="text-sm text-slate-500">📍 {event.venue}</p>
      <p className="text-sm text-slate-500">🗓️ {formatDate(event.date)}</p>

      <div className="my-6 flex items-center justify-between">
        <span className="font-medium text-slate-700">Tickets</span>
        <div className="flex items-center gap-3">
          <button className={stepper} disabled={tickets <= 1} onClick={() => setTickets(tickets - 1)} aria-label="Fewer tickets">−</button>
          <span className="w-6 text-center text-lg font-semibold" aria-live="polite">{tickets}</span>
          <button className={stepper} disabled={tickets >= event.seatsAvailable} onClick={() => setTickets(tickets + 1)} aria-label="More tickets">+</button>
        </div>
      </div>

      <div className="mb-4 flex justify-between rounded-lg bg-indigo-50 px-4 py-3">
        <span className="text-slate-600">Total ({formatPrice(event.price)} × {tickets})</span>
        <span className="font-bold text-indigo-700">{formatPrice(event.price * tickets)}</span>
      </div>

      {error && <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <button
        onClick={confirm}
        disabled={loading}
        className="w-full rounded-lg bg-indigo-600 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
      >
        {loading ? "Booking..." : "Confirm booking"}
      </button>
    </Modal>
  );
}