import { formatDate, formatPrice, hasStarted } from "../utils/format";

const BADGE = {
  concert: "♫",
  conference: "✦",
  sports: "◉",
  theatre: "✧",
};

export default function EventCard({ event, onBook }) {
  const soldOut = event.seatsAvailable === 0;
  const started = hasStarted(event.date);
  const label = started ? "Started" : soldOut ? "Sold out" : "Book";
  const category = event.category || "event";

  return (
    <article className="event-card">
      <div className={`event-art event-art-${category}`}>
        <div className="event-art-meta">
          <span className="event-art-kicker">An occasion to remember</span>
          <span className="event-art-category">{category}</span>
        </div>
        <span className="event-art-icon" aria-hidden="true">{BADGE[category] || "✳"}</span>
      </div>
      <div className="event-card-content">
        <div className="event-card-top">
          <span className="category-pill">{category}</span>
          <span className="event-code">{event.code}</span>
        </div>
        <h3 className="event-name">{event.name}</h3>
        <p className="event-detail"><span className="event-detail-icon" aria-hidden="true">⌖</span>{event.venue}</p>
        <p className="event-detail"><span className="event-detail-icon" aria-hidden="true">◷</span>{formatDate(event.date)}</p>
        <div className="event-card-bottom">
          <div>
            <p className="event-price">{formatPrice(event.price)}</p>
            <p className="event-price-caption">per ticket</p>
            <p className={`seats-caption ${event.seatsAvailable <= 10 ? "seats-caption-low" : ""}`}>
              {soldOut ? "No seats left" : `${event.seatsAvailable} seats left`}
            </p>
          </div>
          <button
            disabled={soldOut || started}
            onClick={() => onBook(event)}
            className="button-primary"
          >
            {label} <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </article>
  );
}