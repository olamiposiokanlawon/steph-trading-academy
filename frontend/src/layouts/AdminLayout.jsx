import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const LINKS = [["/admin", "Overview", true], ["/admin/students", "Students"], ["/admin/payments", "Payments"], ["/admin/courses", "Course"],
  ["/admin/modules", "Modules & lessons"], ["/admin/testimonials", "Testimonials"], ["/admin/accomplishments", "Accomplishments"], ["/admin/services", "Pricing options"], ["/admin/settings", "Settings"], ["/admin/diagnostics", "System check"]];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const out = async () => { await logout(); nav("/admin/login"); };
  return (
    <div className="admin">
      <aside className={`side ${open ? "open" : ""}`}>
        <div className="side-head"><b>Steph Academy</b><button className="burger show" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><span /><span /><span /></button></div>
        <nav aria-label="Admin">
          {LINKS.map(([to, label, end]) => <NavLink key={to} to={to} end={!!end} onClick={() => setOpen(false)}>{label}</NavLink>)}
          <a href="/" target="_blank" rel="noopener noreferrer">View website ↗</a>
        </nav>
        <div className="side-foot"><small>{user?.email}</small><button className="linkbtn" onClick={out}>Log out</button></div>
      </aside>
      <main className="admin-main"><Outlet /></main>
    </div>
  );
}
