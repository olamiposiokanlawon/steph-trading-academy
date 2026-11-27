import { useState } from "react";
import Field from "../../components/Field";
import Modal from "../../components/Modal";
import { Empty, ErrorState, Loading, Notice } from "../../components/States";
import useAsync from "../../hooks/useAsync";
import { admin } from "../../services/api";

export default function Testimonials() {
  const { data, error, loading, reload } = useAsync(() => admin.get("testimonials"), []);
  const [edit, setEdit] = useState(null);
  const [m, setM] = useState(null);

  async function save(e) {
    e.preventDefault(); setM(null);
    const { id, name, text, context, is_published, order } = edit;
    const obj = { name, text, context, is_published: is_published ? "true" : "false", order: order || 0 };
    if (edit.newPhoto) obj.photo = edit.newPhoto;
    try { id ? await admin.updateForm("testimonials", id, obj) : await admin.createForm("testimonials", obj); setEdit(null); reload(); } catch (x) { setM(x); }
  }
  async function del(t) { if (window.confirm(`Delete the testimonial from ${t.name}?`)) { try { await admin.remove("testimonials", t.id); reload(); } catch (x) { setM(x); } } }

  return (
    <><h1 className="h2">Testimonials</h1>
      <p className="muted">Only add real testimonials from real students.</p>
      <button className="btn sm" onClick={() => setEdit({ name: "", text: "", context: "", is_published: true })}>+ Add testimonial</button>
      {loading ? <Loading /> : error ? <ErrorState error={error} onRetry={reload} /> : !data.length ? <Empty title="No testimonials yet">Add your first real testimonial.</Empty> : (
        <div className="tlist">{data.map((t) => <div className="card" key={t.id}>
          {t.photo && <img className="avatar" src={t.photo} alt="" />}<b>{t.name}</b> {!t.is_published && <span className="pill inactive">hidden</span>}<p>“{t.text}”</p><small className="muted">{t.context}</small>
          <div className="ctas"><button className="btn ghost sm" onClick={() => setEdit({ ...t })}>Edit</button><button className="btn ghost sm" onClick={() => del(t)}>Delete</button></div></div>)}</div>)}
      {edit && <Modal title={edit.id ? "Edit testimonial" : "Add testimonial"} onClose={() => setEdit(null)}>
        <form onSubmit={save}>
          <Field label="Student name" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} required error={m?.fields?.name} />
          <Field as="textarea" rows="4" label="Testimonial" value={edit.text} onChange={(e) => setEdit({ ...edit, text: e.target.value })} required error={m?.fields?.text} />
          <Field label="Context (optional)" value={edit.context} onChange={(e) => setEdit({ ...edit, context: e.target.value })} />
          <Field label="Student photo (optional)" type="file" accept="image/*" onChange={(e) => setEdit({ ...edit, newPhoto: e.target.files[0] })} error={m?.fields?.photo} />
          <label className="check"><input type="checkbox" checked={!!edit.is_published} onChange={(e) => setEdit({ ...edit, is_published: e.target.checked })} /> Show on website</label>
          {m && !Object.keys(m.fields || {}).length && <Notice kind="error">{m.message}</Notice>}
          <button className="btn sm">Save</button></form></Modal>}
    </>
  );
}
