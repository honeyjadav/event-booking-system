import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/useAuth";

const linkClass = ({ isActive }) =>
  `nav-link ${isActive ? "nav-link-active" : ""}`;

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const initials = user?.name
    ?.split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="topbar">
      <nav className="nav-inner" aria-label="Main navigation">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">✳</span>
          <span>TicketHub</span>
        </Link>
        <div className="nav-links">
          <NavLink to="/" end className={linkClass}>Events</NavLink>
          <NavLink to="/my-bookings" className={linkClass}>My Bookings</NavLink>
          {isAdmin && <NavLink to="/admin" className={linkClass}>Admin</NavLink>}
        </div>
        <div className="nav-actions">
          {user && (
            <span className="user-chip">
              <span className="user-avatar" aria-hidden="true">{initials}</span>
              <span className="user-name">{user.name}</span>
            </span>
          )}
          <button onClick={logout} className="logout-button">Log out</button>
        </div>
      </nav>
    </header>
  );
}