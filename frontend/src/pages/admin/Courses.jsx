import { useState } from "react";
import Field from "../../components/Field";
import { ErrorState, Loading, Notice } from "../../components/States";
import useAsync from "../../hooks/useAsync";
import { admin } from "../../services/api";

const toLocalInput = (iso) => {
  if (!iso) return "";
  const d = new Date(iso), p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

function CourseForm({ course, onSaved }) {
  const [f, setF] = useState(course || { title: "", slug: "", description: "", early_bird_price: 30000, regular_price: 50000, promo_active: true, duration_weeks: 6, is_published: true });
  const [m, setM] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  async function save(e) {
    e.preventDefault(); setM(null);
    const body = { ...f, slug: f.slug || f.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") };
    try { f.id ? await admin.update("courses", f.id, body) : await admin.create("courses", body); setM({ ok: "Saved." }); onSaved(); } catch (x) { setM({ err: x }); }
  }
  const er = m?.err?.fields || {};
  return (
    <form className="card" onSubmit={save}>
      <Field label="Course title" value={f.title} onChange={set("title")} error={er.title} />
      <Field as="textarea" rows="4" label="Description" value={f.description} onChange={set("description")} />
      <div className="grid2"><Field label="Early-bird price (₦)" type="number" min="1" value={f.early_bird_price} onChange={set("early_bird_price")} error={er.early_bird_price} />
        <Field label="Regular price (₦)" type="number" min="1" value={f.regular_price} onChange={set("regular_price")} error={er.regular_price} /></div>
      <div className="grid2"><Field label="Duration (weeks)" type="number" min="1" value={f.duration_weeks} onChange={set("duration_weeks")} />
        <Field label="URL slug" value={f.slug} onChange={set("slug")} error={er.slug} /></div>
      <Field label="Early-bird ends (date & time)" type="datetime-local" value={toLocalInput(f.early_bird_ends_at)}
        onChange={(e) => setF({ ...f, early_bird_ends_at: e.target.value ? new Date(e.target.value).toISOString() : null })} error={er.early_bird_ends_at}
        hint="Uses this computer's timezone. Drives the website countdown; after this moment the regular price is charged automatically. Leave empty for no countdown." />
      <label className="check"><input type="checkbox" checked={f.promo_active} onChange={set("promo_active")} /> Early-bird promotion active (students pay the early-bird price; turn off to charge the regular price)</label>
      <label className="check"><input type="checkbox" checked={f.is_published} onChange={set("is_published")} /> Published (visible on the website and open for enrolment)</label>
      {m?.ok && <Notice>{m.ok}</Notice>}{m?.err && !Object.keys(er).length && <Notice kind="error">{m.err.message}</Notice>}
      <button className="btn sm">Save course</button>
    </form>
  );
}

export default function Courses() {
  const { data, error, loading, reload } = useAsync(() => admin.get("courses"), []);
  const [adding, setAdding] = useState(false);
  if (loading) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  return (
    <><h1 className="h2">Course</h1>
      <p className="muted">The price students pay is set here and is always read by the server at checkout.</p>
      {data.map((c) => <CourseForm key={c.id + c.title} course={c} onSaved={reload} />)}
      {adding ? <CourseForm onSaved={() => { setAdding(false); reload(); }} /> : <button className="btn ghost sm" onClick={() => setAdding(true)}>+ Add another course</button>}
      <p className="note">Only the first published course is shown on the website and sold at checkout.</p></>
  );
}
