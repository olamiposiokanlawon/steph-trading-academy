import { useState } from "react";
import Field from "../../components/Field";
import Modal from "../../components/Modal";
import { Empty, ErrorState, Loading, Notice } from "../../components/States";
import useAsync from "../../hooks/useAsync";
import { admin } from "../../services/api";

const move = (arr, i, d) => { const a = [...arr]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; };

export default function Accomplishments() {
  const { data, error, loading, reload } = useAsync(() => admin.get("accomplishments"), []);
  const [edit, setEdit] = useState(null);
  const [m, setM] = useState(null);

  async function save(e) {
    e.preventDefault(); setM(null);
    const obj = { title: edit.title, is_published: edit.is_published ? "true" : "false", order: edit.order ?? (data?.length || 0) + 1 };
    if (edit.newImage) obj.image = edit.newImage;
    try { edit.id ? await admin.updateForm("accomplishments", edit.id, obj) : await admin.createForm("accomplishments", obj); setEdit(null); reload(); } catch (x) { setM(x); }
  }
  const run = async (fn) => { setM(null); try { await fn(); reload(); } catch (x) { setM(x); } };

  return (
    <><h1 className="h2">Accomplishments</h1>
      <p className="muted">Add only verified highlights, each with a photo and a short caption. The section stays hidden on the website until you add one.</p>
      <button className="btn sm" onClick={() => { setM(null); setEdit({ title: "", is_published: true }); }}>+ Add accomplishment</button>
      {m && !edit && <Notice kind="error">{m.message}</Notice>}
      {loading ? <Loading /> : error ? <ErrorState error={error} onRetry={reload} /> : !data.length ? <Empty title="No accomplishments yet">Add a photo and caption to show this section.</Empty> : (
        <div className="tlist">{data.map((a, i) => <div className="card" key={a.id}>
          {a.image ? <img className="thumb" src={a.image} alt={a.title} /> : <p className="muted small">No photo yet</p>}
          <p><b>{a.title}</b> {!a.is_published && <span className="pill inactive">hidden</span>}</p>
          <div className="ctas">
            <button className="icon" aria-label="Move earlier" disabled={!i} onClick={() => run(() => admin.reorder("accomplishments", move(data, i, -1).map((x) => x.id)))}>↑</button>
            <button className="icon" aria-label="Move later" disabled={i === data.length - 1} onClick={() => run(() => admin.reorder("accomplishments", move(data, i, 1).map((x) => x.id)))}>↓</button>
            <button className="btn ghost sm" onClick={() => { setM(null); setEdit({ ...a }); }}>Edit</button>
            <button className="btn ghost sm" onClick={() => window.confirm(`Delete "${a.title}"?`) && run(() => admin.remove("accomplishments", a.id))}>Delete</button></div></div>)}</div>)}
      {edit && <Modal title={edit.id ? "Edit accomplishment" : "Add accomplishment"} onClose={() => setEdit(null)}>
        <form onSubmit={save}>
          <Field label="Caption" value={edit.title} maxLength={200} onChange={(e) => setEdit({ ...edit, title: e.target.value })} required error={m?.fields?.title} />
          <Field label="Photo" type="file" accept="image/*" onChange={(e) => setEdit({ ...edit, newImage: e.target.files[0] })} error={m?.fields?.image} hint="Portrait photos (4:5) look best. Under 8MB." />
          <label className="check"><input type="checkbox" checked={!!edit.is_published} onChange={(e) => setEdit({ ...edit, is_published: e.target.checked })} /> Show on website</label>
          {m && !Object.keys(m.fields || {}).length && <Notice kind="error">{m.message}</Notice>}
          <button className="btn sm">Save</button></form></Modal>}
    </>
  );
}
