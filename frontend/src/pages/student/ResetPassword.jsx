import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import Seo from "../../components/Seo";
import Field from "../../components/Field";
import { Notice } from "../../components/States";
import { auth } from "../../services/api";

export default function ResetPassword() {
  const { uid, token } = useParams();
  const [pw, setPw] = useState("");
  const [state, setState] = useState({});
  async function submit(e) {
    e.preventDefault(); setState({ busy: true });
    try { await auth.reset({ uid, token, new_password: pw }); setState({ done: true }); } catch (err) { setState({ err }); }
  }
  return (
    <div className="auth-wrap"><Seo title="Choose a new password" noindex />
      <form className="auth-card" onSubmit={submit}>
        <h1 className="h2">Choose a new password</h1>
        {state.done ? <><Notice>Your password has been updated.</Notice><p><Link className="btn" to="/student/login">Log in</Link></p></> : <>
          <Field label="New password" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} required error={state.err?.fields?.new_password} />
          {state.err && !state.err.fields?.new_password && <Notice kind="error">{state.err.message}</Notice>}
          <button className="btn block" disabled={state.busy}>{state.busy ? "Saving…" : "Update password"}</button></>}
      </form>
    </div>
  );
}
