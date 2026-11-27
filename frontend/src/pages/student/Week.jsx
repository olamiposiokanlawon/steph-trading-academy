import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import Seo from "../../components/Seo";
import VideoPlayer from "../../components/VideoPlayer";
import { Empty, ErrorState, Loading, Notice } from "../../components/States";
import useAsync from "../../hooks/useAsync";
import { student } from "../../services/api";

export default function Week() {
  const { weekId } = useParams();
  const [q, setQ] = useSearchParams();
  const nav = useNavigate();
  const { data, error, loading, reload, setData } = useAsync(() => student.week(weekId), [weekId]);
  const [msg, setMsg] = useState(null);
  useEffect(() => { if (error?.status === 403) nav("/student/dashboard", { replace: true }); }, [error, nav]);
  if (loading) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const lessons = data.lessons;
  const current = lessons.find((l) => String(l.id) === q.get("lesson")) || lessons[0];

  async function toggle(l) {
    setMsg(null);
    try {
      await student.complete(l.id, !l.completed);
      setData({ ...data, lessons: lessons.map((x) => (x.id === l.id ? { ...x, completed: !l.completed } : x)) });
    } catch (e) { setMsg(e.message); }
  }
  const done = lessons.filter((l) => l.completed).length;
  const pct = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
  const mods = data.all_modules;
  const idx = mods.findIndex((m) => m.id === data.module.id);

  return (
    <>
      <Seo title={data.module.title} noindex />
      <p className="crumbs"><Link to="/student/course">My course</Link> / Week {data.module.order}</p>
      <h1 className="h2">{data.module.title}</h1>
      <p className="muted">Week {data.module.order} — {pct}% complete</p>
      {!lessons.length ? <Empty title="Lessons coming soon">This week's lessons haven't been published yet.</Empty> : (
        <div className="lesson-layout">
          <div>
            <VideoPlayer url={current.video_url} title={current.title} />
            <h2 className="h3">{current.title}</h2>
            {current.description && <p>{current.description}</p>}
            {msg && <Notice kind="error">{msg}</Notice>}
            <button className={`btn ${current.completed ? "ghost" : ""}`} onClick={() => toggle(current)}>{current.completed ? "✓ Completed — undo" : "Mark as complete"}</button>
            {current.resources.length > 0 && <div className="resources"><h3>Resources</h3>
              {current.resources.map((r) => <a key={r.id} className="res" href={r.url} download>↓ {r.title}</a>)}</div>}
          </div>
          <aside className="lesson-side"><h3>Lessons</h3>
            <ul className="lesson-list">{lessons.map((l) => (
              <li key={l.id} className={l.id === current.id ? "cur" : ""}><span className={`tick ${l.completed ? "on" : ""}`}>{l.completed ? "✓" : ""}</span>
                <button className="linkbtn" onClick={() => setQ({ lesson: l.id })}>{l.title}</button></li>))}</ul></aside>
        </div>)}
      <div className="week-nav">
        {idx > 0 ? <Link className="btn ghost sm" to={`/student/course/week/${mods[idx - 1].id}`}>← Previous week</Link> : <span />}
        {idx < mods.length - 1 && <Link className="btn ghost sm" to={`/student/course/week/${mods[idx + 1].id}`}>Next week →</Link>}
      </div>
    </>
  );
}
