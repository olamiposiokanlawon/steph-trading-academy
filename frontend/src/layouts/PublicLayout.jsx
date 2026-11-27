import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { useSite } from "../context/SiteContext";
import { useAuth } from "../context/AuthContext";
import Button from "../components/Button";
import { RISK } from "../content/copy";

const NAV = [["/", "Home"], ["/about", "About Steph"], ["/course", "Programme"], ["/#faq", "FAQs"]];

export function Brand({ settings, to = "/" }) {
  return (
    <Link to={to} className="logo" aria-label={settings.brand_name}>
      {settings.logo ? <img src={settings.logo} alt={settings.brand_name} /> : <>Steph <i>Trading</i> Academy</>}
    </Link>
  );
}

export default function PublicLayout() {
  const { settings: s } = useSite();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const socials = [["Instagram", s.instagram_url], ["TikTok", s.tiktok_url], ["YouTube", s.youtube_url], ["X", s.x_url]].filter((x) => x[1]);

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="top">
        <div className="wrap bar">
          <Brand settings={s} />
          <nav aria-label="Main" className={open ? "open" : ""}>
            <ul>
              {NAV.map(([to, label]) => <li key={to}><NavLink to={to} end onClick={close}>{label}</NavLink></li>)}
              <li><Link to={user ? (user.role === "admin" ? "/admin" : "/student/dashboard") : "/student/login"} onClick={close}>{user ? "My account" : "Student login"}</Link></li>
              <li><Button to="/enrol" size="sm" onClick={close}>Enrol Now</Button></li>
            </ul>
          </nav>
          <button className="burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><span /><span /><span /></button>
        </div>
      </header>
      <main id="main"><Outlet /></main>
      <footer className="foot">
        <div className="wrap">
          <div className="fgrid">
            <div><b className="flogo">{s.brand_name}</b><p>6 Weeks Forex Trading Training. Education only.</p></div>
            <div><h4>Navigate</h4><ul>{NAV.map(([to, l]) => <li key={to}><Link to={to}>{l}</Link></li>)}<li><Link to="/student/login">Student login</Link></li></ul></div>
            <div><h4>Connect</h4><ul>{socials.map(([n, u]) => <li key={n}><a href={u} target="_blank" rel="noopener noreferrer">{n}</a></li>)}
              {s.telegram_url && <li><a href={s.telegram_url} target="_blank" rel="noopener noreferrer">Telegram</a></li>}
              {!socials.length && !s.telegram_url && <li className="muted">Links coming soon</li>}</ul></div>
            <div><h4>Contact</h4><ul>{s.contact_email && <li><a href={`mailto:${s.contact_email}`}>{s.contact_email}</a></li>}
              {s.whatsapp && <li><a href={`https://wa.me/${s.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">WhatsApp: {s.whatsapp}</a></li>}
              {!s.contact_email && !s.whatsapp && <li className="muted">Contact details coming soon</li>}</ul></div>
          </div>
          <p className="legal"><Link to="/legal/privacy">Privacy Policy</Link> · <Link to="/legal/terms">Terms &amp; Conditions</Link> · <Link to="/legal/refund">Refund Policy</Link> · <Link to="/legal/risk">Risk Disclaimer</Link></p>
          <p className="fine">{RISK}</p>
          <p className="copy">© {new Date().getFullYear()} {s.brand_name}. All rights reserved.</p>
        </div>
      </footer>
    </>
  );
}
