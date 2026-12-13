import { formatDate, formatPrice, hasStarted } from "../utils/format";

const BADGE = {
  concert: "bg-pink-100 text-pink-700",
  conference: "bg-blue-100 text-blue-700",
  sports: "bg-green-100 text-green-700",
  theatre: "bg-amber-100 text-amber-700",
};

export default function EventCard({ event, onBook }) {
  const soldOut = event.seatsAvailable === 0;
  const started = hasStarted(event.date);
  const label = started ? "Started" : soldOut ? "Sold out" : "Book";

  return (
    <article className="flex flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:shadow-md">
      <div className="mb-3 flex items-center justify-between">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${BADGE[event.category]}`}>
          {event.category}
        </span>
        <span className="text-xs text-slate-400">{event.code}</span>
      </div>
      <h3 className="text-lg font-bold text-slate-900">{event.name}</h3>
      <p className="mt-1 text-sm text-slate-500">📍 {event.venue}</p>
      <p className="text-sm text-slate-500">🗓️ {formatDate(event.date)}</p>
      <div className="mt-4 flex items-end justify-between">
        <div>
          <p className="text-xl font-bold text-indigo-600">{formatPrice(event.price)}</p>
          <p className={`text-xs ${event.seatsAvailable <= 10 ? "text-red-500" : "text-slate-400"}`}>
            {soldOut ? "No seats left" : `${event.seatsAvailable} seats left`}
          </p>
        </div>
        <button
          disabled={soldOut || started}
          onClick={() => onBook(event)}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {label}
        </button>
      </div>
    </article>
  );
}