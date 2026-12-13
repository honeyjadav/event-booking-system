import { Link } from "react-router-dom";

export default function AuthCard({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <section className="auth-showcase" aria-label="TicketHub">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">✳</span>
          <span>TicketHub</span>
        </Link>
        <div className="auth-showcase-copy">
          <span className="auth-kicker">Good times, booked.</span>
          <h1>Make room for something memorable.</h1>
          <p>Discover the shows, gatherings and big moments happening around you.</p>
        </div>
        <span className="auth-note">Your next story starts with a ticket.</span>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <h2>{title}</h2>
          <p className="auth-card-subtitle">{subtitle}</p>
          {children}
        </div>
      </section>
    </div>
  );
}