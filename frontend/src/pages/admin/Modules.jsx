import { useState } from "react";
import Field from "../../components/Field";
import Modal from "../../components/Modal";
import { Empty, ErrorState, Loading, Notice } from "../../components/States";
import useAsync from "../../hooks/useAsync";
import { admin } from "../../services/api";

const move = (arr, i, d) => { const a = [...arr]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; };

function LessonEditor({ lesson, moduleId, onClose, onSaved }) {
  const [f, setF] = useState(lesson || { title: "", description: "", video_url: "", is_published: true });
  const [m, setM] = useState(null);
  const [file, setFile] = useState(null);
  const [rt, setRt] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const er = m?.fields || {};

  async function save(e) {
    e.preventDefault(); setM(null);
    try {
      if (f.id) await admin.update("lessons", f.id, { title: f.title, description: f.description, video_url: f.video_url, is_published: f.is_published });
      else await admin.create("lessons", { ...f, module: moduleId });
      onSaved(); onClose();
    } catch (x) { setM(x); }
  }
  async function upload() {
    if (!file) return;
    setM(null);
    try { await admin.createForm("resources", { lesson: f.id, title: rt || file.name, file }); setFile(null); setRt(""); onSaved(true); } catch (x) { setM(x); }
  }
  async function delRes(r) { try { await admin.remove("resources", r.id); onSaved(true); } catch (x) { setM(x); } }

  return (
    <Modal title={f.id ? "Edit lesson" : "Add lesson"} onClose={onClose} wide>
      <form onSubmit={save}>
        <Field label="Lesson title" value={f.title} onChange={set("title")} required error={er.title} />
        <Field as="textarea" rows="3" label="Description" value={f.description} onChange={set("description")} />
        <Field label="Video URL" value={f.video_url} onChange={set("video_url")} placeholder="https://… (YouTube, Vimeo, Bunny/Cloudflare embed URL, or .mp4)" error={er.video_url} hint="Paste the hosted video or embed link." />
        <label className="check"><input type="checkbox" checked={f.is_published} onChange={set("is_published")} /> Published (visible to students)</label>
        {m && !Object.keys(er).length && <Notice kind="error">{m.message}</Notice>}
        <button className="btn sm">Save lesson</button>
      </form>
      {f.id ? <div className="res-admin"><h4>PDF / resources</h4>
        {(f.resources || []).map((r) => <p key={r.id} className="small">{r.title} <small className="muted">({r.filename})</small> <button className="linkbtn" onClick={() => delRes(r)}>Remove</button></p>)}
        <Field label="Resource title" value={rt} onChange={(e) => setRt(e.target.value)} />
        <Field label="File (PDF, Office, image, ZIP — max 25MB)" type="file" onChange={(e) => setFile(e.target.files[0])} error={er.file} />
        <button className="btn ghost sm" type="button" onClick={upload} disabled={!file}>Upload file</button></div>
        : <p className="note">Save the lesson first, then upload PDFs/resources.</p>}
    </Modal>
  );
}

export default function Modules() {
  const courses = useAsync(() => admin.get("courses"), []);
  const [courseId, setCourseId] = useState(null);
  const cid = courseId || courses.data?.[0]?.id;
  const mods = useAsync(() => (cid ? admin.get("modules", { course: cid }) : Promise.resolve([])), [cid]);
  const [open, setOpen] = useState(null);
  const [lessons, setLessons] = useState({});
  const [edit, setEdit] = useState(null);
  const [mEdit, setMEdit] = useState(null);
  const [msg, setMsg] = useState(null);

  const loadLessons = async (id) => { try { setLessons((l) => ({ ...l, [id]: [] })); setLessons((l) => ({ ...l })); const r = await admin.get("lessons", { module: id }); setLessons((l) => ({ ...l, [id]: r })); return r; } catch (e) { setMsg(e.message); } };
  const toggle = (id) => { if (open === id) setOpen(null); else { setOpen(id); loadLessons(id); } };
  const run = async (fn) => { setMsg(null); try { await fn(); } catch (e) { setMsg(e.message); } };

  if (courses.loading) return <Loading />;
  if (courses.error) return <ErrorState error={courses.error} onRetry={courses.reload} />;
  if (!courses.data.length) return <Empty title="Create a course first">Go to Course and add your programme.</Empty>;

  const list = mods.data || [];
  const reorderMods = (i, d) => run(async () => { await admin.reorder("modules", move(list, i, d).map((m) => m.id)); mods.reload(); });
  const ls = lessons[open] || [];
  const reorderLessons = (i, d) => run(async () => { await admin.reorder("lessons", move(ls, i, d).map((l) => l.id)); loadLessons(open); });
  const saveModule = (e) => { e.preventDefault(); run(async () => {
    const body = { title: mEdit.title, description: mEdit.description };
    mEdit.id ? await admin.update("modules", mEdit.id, body) : await admin.create("modules", { ...body, course: cid, order: list.length + 1 });
    setMEdit(null); mods.reload(); }); };

  return (
    <><h1 className="h2">Modules & lessons</h1>
      {courses.data.length > 1 && <select value={cid} onChange={(e) => setCourseId(+e.target.value)} aria-label="Course">{courses.data.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>}
      <button className="btn sm" onClick={() => setMEdit({ title: "", description: "" })}>+ Add module (week)</button>
      {msg && <Notice kind="error">{msg}</Notice>}
      {mods.loading ? <Loading /> : mods.error ? <ErrorState error={mods.error} onRetry={mods.reload} /> : !list.length ? <Empty title="No modules yet">Add Week 1 to get started.</Empty> :
        list.map((m, i) => (
          <section className="card mod" key={m.id}>
            <div className="mod-head">
              <button className="linkbtn grow" onClick={() => toggle(m.id)} aria-expanded={open === m.id}><b>{m.title}</b> <small className="muted">· {m.lesson_count} lesson(s)</small></button>
              <span className="nowrap"><button className="icon" aria-label="Move up" disabled={!i} onClick={() => reorderMods(i, -1)}>↑</button><button className="icon" aria-label="Move down" disabled={i === list.length - 1} onClick={() => reorderMods(i, 1)}>↓</button>
                <button className="btn ghost sm" onClick={() => setMEdit(m)}>Edit</button>
                <button className="btn ghost sm" onClick={() => window.confirm(`Delete "${m.title}" and all its lessons?`) && run(async () => { await admin.remove("modules", m.id); mods.reload(); })}>Delete</button></span>
            </div>
            {open === m.id && <div className="mod-body">
              {!ls.length && <p className="muted">No lessons yet.</p>}
              {ls.map((l, j) => <div className="lrow" key={l.id}><span className="grow">{l.title} {!l.is_published && <span className="pill inactive">hidden</span>} <small className="muted">{l.video_url ? "video ✓" : "no video"} · {l.resources.length} file(s)</small></span>
                <span className="nowrap"><button className="icon" aria-label="Move up" disabled={!j} onClick={() => reorderLessons(j, -1)}>↑</button><button className="icon" aria-label="Move down" disabled={j === ls.length - 1} onClick={() => reorderLessons(j, 1)}>↓</button>
                  <button className="btn ghost sm" onClick={() => setEdit({ lesson: l, moduleId: m.id })}>Edit</button>
                  <button className="btn ghost sm" onClick={() => window.confirm(`Delete lesson "${l.title}"?`) && run(async () => { await admin.remove("lessons", l.id); loadLessons(m.id); mods.reload(); })}>Delete</button></span></div>)}
              <button className="btn sm" onClick={() => setEdit({ lesson: null, moduleId: m.id })}>+ Add lesson</button></div>}
          </section>))}
      {edit && <LessonEditor key={`${edit.lesson?.id}-${edit.lesson?.resources?.length}`} lesson={edit.lesson} moduleId={edit.moduleId} onClose={() => setEdit(null)}
        onSaved={async (keep) => { const r = await loadLessons(edit.moduleId); mods.reload(); if (keep && edit.lesson) setEdit({ ...edit, lesson: r.find((x) => x.id === edit.lesson.id) }); }} />}
      {mEdit && <Modal title={mEdit.id ? "Edit module" : "Add module"} onClose={() => setMEdit(null)}><form onSubmit={saveModule}>
        <Field label="Title" value={mEdit.title} onChange={(e) => setMEdit({ ...mEdit, title: e.target.value })} required placeholder="Week 1 — Introduction to Forex Trading" />
        <Field as="textarea" rows="3" label="Description" value={mEdit.description} onChange={(e) => setMEdit({ ...mEdit, description: e.target.value })} />
        <button className="btn sm">Save</button></form></Modal>}
    </>
  );
}
