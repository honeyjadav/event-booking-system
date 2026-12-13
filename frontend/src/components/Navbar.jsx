import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
    isActive ? "bg-white/20 text-white" : "text-indigo-100 hover:bg-white/10"
  }`;

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  return (
    <header className="bg-gradient-to-r from-indigo-600 to-purple-600 shadow">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link to="/" className="text-lg font-bold text-white">🎟️ TicketHub</Link>
        <div className="flex flex-wrap items-center gap-1">
          <NavLink to="/" end className={linkClass}>Events</NavLink>
          <NavLink to="/my-bookings" className={linkClass}>My Bookings</NavLink>
          {isAdmin && <NavLink to="/admin" className={linkClass}>Admin</NavLink>}
          <span className="ml-2 hidden text-sm text-indigo-100 sm:inline">{user.name}</span>
          <button onClick={logout} className="ml-1 rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50">
            Log out
          </button>
        </div>
      </nav>
    </header>
  );
}