import { useState } from "react";
import { Link } from "react-router-dom";
import Seo from "../../components/Seo";
import Field from "../../components/Field";
import { Notice } from "../../components/States";
import { auth } from "../../services/api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState({});
  async function submit(e) {
    e.preventDefault(); setState({ busy: true });
    try { await auth.forgot(email); setState({ sent: true }); } catch (err) { setState({ err }); }
  }
  return (
    <div className="auth-wrap"><Seo title="Reset password" noindex />
      <form className="auth-card" onSubmit={submit}>
        <span className="eyebrow">Student portal</span><h1 className="h2">Reset your password</h1>
        {state.sent ? <Notice>If an account exists for {email}, we've sent a reset link. Check your inbox (and spam).</Notice> : <>
          <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          {state.err && <Notice kind="error">{state.err.message}</Notice>}
          <button className="btn block" disabled={state.busy}>{state.busy ? "Sending…" : "Send reset link"}</button></>}
        <p className="note"><Link to="/student/login">Back to login</Link></p>
      </form>
    </div>
  );
}
