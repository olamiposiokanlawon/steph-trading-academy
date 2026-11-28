import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Seo from "../../components/Seo";
import Field from "../../components/Field";
import { Notice } from "../../components/States";
import { useAuth } from "../../context/AuthContext";
import { useSite } from "../../context/SiteContext";
import { payments } from "../../services/api";
import { naira } from "../../utils/format";
import useEarlyBird from "../../hooks/useEarlyBird";

export default function Enrol() {
  const { user, register } = useAuth();
  const { course, enrolmentOpen } = useSite();
  const eb = useEarlyBird(course);
  const nav = useNavigate();
  const [f, setF] = useState({ full_name: "", email: "", password: "" });
  const [method, setMethod] = useState("paystack");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [bank, setBank] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setErr(null); setBusy(true);
    try {
      if (!user) await register(f);                        // 1. create account (logs the student in)
      if (method === "bank") setBank(await payments.bank());   // 2a. bank details + reference
      else {
        const p = await payments.initialize();               // 2b. server creates the Paystack transaction
        window.location.assign(p.authorization_url);         // 3. hosted Paystack checkout; returns to /payment/callback
        return;
      }
    } catch (caught) {
      let ex = caught;
      if (ex.code === "conflict") { nav("/student/dashboard"); return; }
      if (ex.status === 401 && ex.code !== "cookie_blocked") ex = Object.assign(ex, { message: "Your session has expired. Please log in again and retry.", sessionExpired: true });
      setErr(ex);
    }
    setBusy(false);
  }

  if (bank) return (
    <div className="page-narrow wrap"><Seo title="Bank transfer" path="/enrol" noindex />
      <span className="eyebrow">Almost there</span><h1>Complete your transfer</h1>
      <div className="bank-box">
        <div><small>Amount</small><b>{naira(bank.amount)}</b></div><div><small>Bank</small><b>{bank.bank_name}</b></div>
        <div><small>Account name</small><b>{bank.account_name}</b></div><div><small>Account number</small><b>{bank.account_number}</b></div>
        <div><small>Narration / reference</small><b>{bank.reference}</b></div>
      </div>
      <Notice>Use the reference above as your transfer narration. Your access is activated only after our team confirms the payment (usually within 24 hours). You'll get an email when it's done.</Notice>
      <p><Link className="btn" to="/student/dashboard">Go to my dashboard</Link></p>
    </div>
  );

  return (
    <div className="wrap co"><Seo title="Enrol" path="/enrol" description="Secure your place in the 6 Weeks Forex Trading Training." noindex />
      <div>
        <span className="eyebrow">Enrol</span><h1 className="h2">Secure your place</h1>
        <p className="muted">{user ? `You're signed in as ${user.email}.` : "Create your student account. We only ask for what we need."}</p>
        <form onSubmit={submit} noValidate>
          {!user && <>
            <Field label="Full name" value={f.full_name} onChange={set("full_name")} autoComplete="name" required error={err?.fields?.full_name} />
            <Field label="Email address" type="email" value={f.email} onChange={set("email")} autoComplete="email" required error={err?.fields?.email} />
            <Field label="Create a password" type="password" value={f.password} onChange={set("password")} autoComplete="new-password" required hint="At least 8 characters." error={err?.fields?.password} />
            <p className="note">Already have an account? <Link to="/student/login" state={{ from: "/enrol" }}>Log in</Link></p>
          </>}
          <fieldset className="methods"><legend>Payment method</legend>
            <label className="opt"><input type="radio" name="m" checked={method === "paystack"} onChange={() => setMethod("paystack")} /><span><b>Pay with Paystack</b><small>Card, bank transfer or USSD. Instant confirmation.</small></span></label>
            <label className="opt"><input type="radio" name="m" checked={method === "bank"} onChange={() => setMethod("bank")} /><span><b>Bank transfer</b><small>Pay directly. Access starts once our team confirms it.</small></span></label>
          </fieldset>
          {!enrolmentOpen && <Notice kind="error">Enrolment isn't open yet. Please check back soon or contact support.</Notice>}
          {err && !Object.keys(err.fields || {}).length && <Notice kind="error">{err.message}{err.sessionExpired && <> <Link to="/student/login" state={{ from: "/enrol" }}>Log in</Link></>}</Notice>}
          <button className="btn gold block" disabled={busy || !enrolmentOpen}>{busy ? "Please wait…" : method === "bank" ? "Show bank details" : `Pay ${naira(eb.price)} securely`}</button>
        </form>
      </div>
      <aside className="sum"><h3>Order summary</h3>
        <div className="row"><span>{course.title}</span><b>{naira(eb.price)}</b></div>
        {eb.active && <div className="row"><span>Early-bird price</span><span className="muted"><s>{naira(eb.regularPrice)}</s></span></div>}
        <p className="note">Payments are processed securely by Paystack. Card details never touch our servers. Trading involves risk; no profits are guaranteed.</p>
      </aside>
    </div>
  );
}
