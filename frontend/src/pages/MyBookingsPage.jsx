import { useCallback, useEffect, useState } from "react";
import { cancelBooking, getMyBookings } from "../api/bookings";
import { parseApiError } from "../api/errors";
import { useToast } from "../context/ToastContext";
import { formatDate, formatPrice, hasStarted } from "../utils/format";

export default function MyBookingsPage() {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setError("");
    try {
      setBookings(await getMyBookings());
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cancel = async (booking) => {
    if (!window.confirm(`Cancel ${booking.tickets} ticket(s) for ${booking.event?.name}?`)) return;
    setBusyId(booking.id);
    try {
      await cancelBooking(booking.id);
      toast("Booking cancelled");
      await load();
    } catch (err) {
      toast(parseApiError(err).message, "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold text-slate-900">My bookings</h1>
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {loading && <p className="text-slate-500">Loading...</p>}
      {!loading && !error && bookings.length === 0 && (
        <p className="rounded-2xl bg-white p-8 text-center text-slate-500 ring-1 ring-slate-200">
          You have no bookings yet.
        </p>
      )}

      <div className="space-y-3">
        {bookings.map((b) => {
          const canCancel = b.status === "confirmed" && b.event && !hasStarted(b.event.date);
          return (
            <article key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <div>
                <h3 className="font-bold text-slate-900">{b.event?.name ?? "Event removed"}</h3>
                {b.event && <p className="text-sm text-slate-500">📍 {b.event.venue} · 🗓️ {formatDate(b.event.date)}</p>}
                <p className="mt-1 text-sm text-slate-600">
                  {b.tickets} ticket{b.tickets > 1 ? "s" : ""} · {formatPrice(b.totalPrice)} · booked {formatDate(b.bookedAt)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                  b.status === "confirmed" ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"
                }`}>
                  {b.status}
                </span>
                {canCancel && (
                  <button
                    onClick={() => cancel(b)}
                    disabled={busyId === b.id}
                    className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
                  >
                    {busyId === b.id ? "Cancelling..." : "Cancel"}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}