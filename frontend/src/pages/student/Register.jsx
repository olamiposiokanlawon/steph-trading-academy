import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import Seo from "../../components/Seo";
import Field from "../../components/Field";
import { Notice } from "../../components/States";
import { useAuth } from "../../context/AuthContext";

export default function Register() {
  const { user, register } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ full_name: "", email: "", password: "" });
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/student/dashboard" replace />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setErr(null); setBusy(true);
    try { await register(f); nav("/student/dashboard", { replace: true }); } catch (ex) { setErr(ex); setBusy(false); }
  }
  return (
    <div className="auth-wrap"><Seo title="Create account" noindex />
      <form className="auth-card" onSubmit={submit} noValidate>
        <span className="eyebrow">Student portal</span><h1 className="h2">Create your account</h1>
        <Field label="Full name" value={f.full_name} onChange={set("full_name")} autoComplete="name" required error={err?.fields?.full_name} />
        <Field label="Email" type="email" value={f.email} onChange={set("email")} autoComplete="email" required error={err?.fields?.email} />
        <Field label="Password" type="password" value={f.password} onChange={set("password")} autoComplete="new-password" required hint="At least 8 characters." error={err?.fields?.password} />
        {err && !Object.keys(err.fields || {}).length && <Notice kind="error">{err.message}</Notice>}
        <button className="btn block" disabled={busy}>{busy ? "Creating…" : "Create account"}</button>
        <p className="note">Course access starts after your payment is verified. Already have an account? <Link to="/student/login">Log in</Link></p>
      </form>
    </div>
  );
}
