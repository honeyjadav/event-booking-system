import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";

export default function Layout() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="page-shell">
        <Outlet />
      </main>
      <footer className="site-footer">
        <span>© {new Date().getFullYear()} TicketHub</span>
        <span>Find your next moment.</span>
      </footer>
    </div>
  );
}