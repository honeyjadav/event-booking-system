import { useEffect, useState } from "react";
import { cancelBooking, getMyBookings } from "../api/bookings";
import { parseApiError } from "../api/errors";
import { useToast } from "../context/useToast";
import { formatDate, formatPrice, hasStarted } from "../utils/format";

export default function MyBookingsPage() {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    getMyBookings()
      .then((results) => {
        if (active) {
          setBookings(results);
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

  const cancel = async (booking) => {
    if (!window.confirm(`Cancel ${booking.tickets} ticket(s) for ${booking.event?.name}?`)) return;
    setBusyId(booking.id);
    try {
      await cancelBooking(booking.id);
      toast("Booking cancelled");
      setRefreshKey((key) => key + 1);
    } catch (err) {
      toast(parseApiError(err).message, "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <header className="page-heading">
        <div>
          <span className="eyebrow"><span className="eyebrow-dot" /> Your plans, all in one place</span>
          <h1 className="page-title">My bookings</h1>
          <p className="page-description">A little look at what you have to look forward to.</p>
        </div>
        <div className="heading-count"><strong>{bookings.filter((booking) => booking.status === "confirmed").length}</strong> upcoming plans</div>
      </header>
      {error && <p role="alert" className="error-state">{error}</p>}
      {loading && <p className="loading-state">Gathering your plans…</p>}
      {!loading && !error && bookings.length === 0 && (
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">▧</span>
          <h2>Your calendar is wide open</h2>
          <p>Once you book an event, you’ll find all the details right here.</p>
        </div>
      )}

      <div className="booking-list">
        {bookings.map((b) => {
          const canCancel = b.status === "confirmed" && b.event && !hasStarted(b.event.date);
          return (
            <article key={b.id} className="booking-card">
              <div className="booking-event">
                <span className="booking-event-mark" aria-hidden="true">✳</span>
                <div>
                  <h3 className="booking-title">{b.event?.name ?? "Event removed"}</h3>
                  {b.event && <p className="booking-meta">{b.event.venue} · {formatDate(b.event.date)}</p>}
                  <p className="booking-meta">
                    {b.tickets} ticket{b.tickets > 1 ? "s" : ""} · {formatPrice(b.totalPrice)} · booked {formatDate(b.bookedAt)}
                  </p>
                </div>
              </div>
              <div className="booking-actions">
                <span className={`status-pill ${b.status === "confirmed" ? "status-confirmed" : "status-cancelled"}`}>
                  {b.status}
                </span>
                {canCancel && (
                  <button
                    onClick={() => cancel(b)}
                    disabled={busyId === b.id}
                    className="button-danger"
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