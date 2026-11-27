import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useSite } from "../context/SiteContext";
import { useAuth } from "../context/AuthContext";
import { Brand } from "./PublicLayout";

export default function StudentLayout() {
  const { settings } = useSite();
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const out = async () => { await logout(); nav("/student/login"); };
  return (
    <div className="app">
      <header className="top app-top">
        <div className="wrap bar">
          <Brand settings={settings} to="/student/dashboard" />
          <nav className="app-nav" aria-label="Student">
            <NavLink to="/student/dashboard">Dashboard</NavLink>
            <NavLink to="/student/course">My course</NavLink>
            <NavLink to="/student/profile">Profile</NavLink>
            <button className="linkbtn" onClick={out}>Log out</button>
          </nav>
        </div>
      </header>
      <main className="wrap page"><p className="muted hello">Signed in as {user?.email}</p><Outlet /></main>
    </div>
  );
}
