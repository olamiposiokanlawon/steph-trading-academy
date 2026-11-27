import { useState } from "react";
import Seo from "../../components/Seo";
import Field from "../../components/Field";
import { Notice } from "../../components/States";
import { useAuth } from "../../context/AuthContext";
import { auth } from "../../services/api";

export default function Profile() {
  const { user, refresh } = useAuth();
  const [p, setP] = useState({ full_name: user.full_name, phone: user.phone || "" });
  const [pw, setPw] = useState({ old_password: "", new_password: "" });
  const [m1, setM1] = useState(null);
  const [m2, setM2] = useState(null);

  async function saveProfile(e) {
    e.preventDefault(); setM1(null);
    try { await auth.updateMe(p); await refresh(); setM1({ ok: "Profile updated." }); } catch (x) { setM1({ err: x }); }
  }
  async function savePw(e) {
    e.preventDefault(); setM2(null);
    try { await auth.changePassword(pw); setPw({ old_password: "", new_password: "" }); setM2({ ok: "Password changed." }); } catch (x) { setM2({ err: x }); }
  }
  return (
    <><Seo title="Profile" noindex /><h1 className="h2">Profile & settings</h1>
      <div className="two-col">
        <form onSubmit={saveProfile} className="card"><h3>Your details</h3>
          <Field label="Email" value={user.email} disabled />
          <Field label="Full name" value={p.full_name} onChange={(e) => setP({ ...p, full_name: e.target.value })} error={m1?.err?.fields?.full_name} />
          <Field label="Phone (optional)" value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} />
          {m1?.ok && <Notice>{m1.ok}</Notice>}{m1?.err && <Notice kind="error">{m1.err.message}</Notice>}
          <button className="btn sm">Save changes</button></form>
        <form onSubmit={savePw} className="card"><h3>Change password</h3>
          <Field label="Current password" type="password" autoComplete="current-password" value={pw.old_password} onChange={(e) => setPw({ ...pw, old_password: e.target.value })} error={m2?.err?.fields?.old_password} />
          <Field label="New password" type="password" autoComplete="new-password" value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} error={m2?.err?.fields?.new_password} />
          {m2?.ok && <Notice>{m2.ok}</Notice>}{m2?.err && !m2.err.fields?.old_password && !m2.err.fields?.new_password && <Notice kind="error">{m2.err.message}</Notice>}
          <button className="btn sm">Update password</button></form>
      </div></>
  );
}
