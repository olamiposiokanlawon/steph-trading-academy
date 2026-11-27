import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import Seo from "../../components/Seo";
import Field from "../../components/Field";
import { Notice } from "../../components/States";
import { useAuth } from "../../context/AuthContext";
import { CROSS_SITE_API } from "../../services/api";

export default function Login({ scope = "student" }) {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const isAdmin = scope === "admin";
  const [f, setF] = useState({ email: "", password: "" });
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const home = isAdmin ? "/admin" : "/student/dashboard";
  if (user && (!isAdmin || user.role === "admin")) return <Navigate to={loc.state?.from || home} replace />;

  async function submit(e) {
    e.preventDefault(); setErr(null); setBusy(true);
    try { const u = await login(f.email, f.password, isAdmin ? "admin" : undefined); nav(loc.state?.from || (u.role === "admin" && isAdmin ? "/admin" : home), { replace: true }); }
    catch (ex) { setErr(ex); setBusy(false); }
  }
  return (
    <div className="auth-wrap"><Seo title={isAdmin ? "Admin login" : "Student login"} noindex />
      <form className="auth-card" onSubmit={submit} noValidate>
        <span className="eyebrow">{isAdmin ? "Admin" : "Student portal"}</span><h1 className="h2">Log in</h1>
        <Field label="Email" type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
        <Field label="Password" type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required />
        {CROSS_SITE_API && <Notice kind="error">Configuration problem: this site is calling its server on a different address, so login cookies will be blocked. See the deployment guide (clear VITE_API_URL).</Notice>}
        {err && <Notice kind="error">{err.message}</Notice>}
        <button className="btn block" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
        {!isAdmin && <p className="note"><Link to="/student/forgot-password">Forgot password?</Link> · New here? <Link to="/enrol">Enrol</Link> or <Link to="/student/register">create an account</Link></p>}
      </form>
    </div>
  );
}
