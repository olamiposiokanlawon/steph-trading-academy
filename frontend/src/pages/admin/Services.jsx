import { useState } from "react";
import Field from "../../components/Field";
import Modal from "../../components/Modal";
import { Empty, ErrorState, Loading, Notice } from "../../components/States";
import useAsync from "../../hooks/useAsync";
import { admin } from "../../services/api";
import { money } from "../../utils/format";

const move = (arr, i, d) => { const a = [...arr]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; };
const BLANK = { name: "", description: "", price: "", currency: "NGN", note: "", is_active: true };

export default function Services() {
  const { data, error, loading, reload } = useAsync(() => admin.get("services"), []);
  const [edit, setEdit] = useState(null);
  const [m, setM] = useState(null);
  const run = async (fn) => { setM(null); try { await fn(); reload(); } catch (x) { setM(x); } };

  async function save(e) {
    e.preventDefault(); setM(null);
    const body = { name: edit.name, description: edit.description, price: edit.price, currency: edit.currency, note: edit.note, is_active: edit.is_active };
    try { edit.id ? await admin.update("services", edit.id, body) : await admin.create("services", { ...body, order: (data?.length || 0) + 1 }); setEdit(null); reload(); } catch (x) { setM(x); }
  }
  const er = m?.fields || {};
  return (
    <><h1 className="h2">Pricing options</h1>
      <p className="muted">Classes and mentorship shown on the website. Naira options display as ₦, dollar options as $ with “USD”. The 6-week course price and early-bird countdown are managed under Course.</p>
      <button className="btn sm" onClick={() => { setM(null); setEdit({ ...BLANK }); }}>+ Add option</button>
      {m && !edit && <Notice kind="error">{m.message}</Notice>}
      {loading ? <Loading /> : error ? <ErrorState error={error} onRetry={reload} /> : !data.length ? <Empty title="No options yet">Add your first class or mentorship option.</Empty> : (
        <div className="table-wrap"><table><thead><tr><th>Name</th><th>Price</th><th>Status</th><th /></tr></thead>
          <tbody>{data.map((o, i) => <tr key={o.id}><td>{o.name}{o.note && <><br /><small className="muted">{o.note}</small></>}</td>
            <td className="nowrap">{money(o.price, o.currency)} {o.currency}</td><td><span className={`pill ${o.is_active ? "success" : "inactive"}`}>{o.is_active ? "visible" : "hidden"}</span></td>
            <td className="nowrap"><button className="icon" aria-label="Move up" disabled={!i} onClick={() => run(() => admin.reorder("services", move(data, i, -1).map((x) => x.id)))}>↑</button>
              <button className="icon" aria-label="Move down" disabled={i === data.length - 1} onClick={() => run(() => admin.reorder("services", move(data, i, 1).map((x) => x.id)))}>↓</button>{" "}
              <button className="btn ghost sm" onClick={() => { setM(null); setEdit({ ...o }); }}>Edit</button>{" "}
              <button className="btn ghost sm" onClick={() => window.confirm(`Delete "${o.name}"? (Hide it instead if you may need it again.)`) && run(() => admin.remove("services", o.id))}>Delete</button></td></tr>)}</tbody></table></div>)}
      {edit && <Modal title={edit.id ? "Edit option" : "Add option"} onClose={() => setEdit(null)}>
        <form onSubmit={save}>
          <Field label="Name" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} required error={er.name} />
          <Field as="textarea" rows="3" label="Description" value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} hint="Only state what is actually included." error={er.description} />
          <div className="grid2">
            <Field label="Price" type="number" min="1" step="any" value={edit.price} onChange={(e) => setEdit({ ...edit, price: e.target.value })} required error={er.price} />
            <Field as="select" label="Currency" value={edit.currency} onChange={(e) => setEdit({ ...edit, currency: e.target.value })} error={er.currency}>
              <option value="NGN">Nigerian naira (₦)</option><option value="USD">US dollars ($)</option></Field></div>
          <Field label="Badge (optional, e.g. Group)" value={edit.note} maxLength={40} onChange={(e) => setEdit({ ...edit, note: e.target.value })} error={er.note} />
          <label className="check"><input type="checkbox" checked={!!edit.is_active} onChange={(e) => setEdit({ ...edit, is_active: e.target.checked })} /> Show on website</label>
          {m && !Object.keys(er).length && <Notice kind="error">{m.message}</Notice>}
          <button className="btn sm">Save</button></form></Modal>}
    </>
  );
}
