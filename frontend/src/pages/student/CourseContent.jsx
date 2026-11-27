import { Link, useNavigate } from "react-router-dom";
import Seo from "../../components/Seo";
import ProgressBar from "../../components/ProgressBar";
import { Empty, ErrorState, Loading } from "../../components/States";
import useAsync from "../../hooks/useAsync";
import { student } from "../../services/api";
import { useEffect } from "react";

export default function CourseContent() {
  const nav = useNavigate();
  const { data, error, loading, reload } = useAsync(() => student.course(), []);
  useEffect(() => { if (error?.code === "permission_denied" || error?.status === 403) nav("/student/dashboard", { replace: true }); }, [error, nav]);
  if (loading) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  return (
    <><Seo title="My course" noindex />
      <h1 className="h2">{data.course.title}</h1><ProgressBar value={data.percent} label="Course progress" /><p className="muted">{data.percent}% complete</p>
      {!data.modules.length && <Empty title="No weeks yet">Weeks will appear here as they are added.</Empty>}
      {data.modules.map((m) => (
        <section key={m.id} className="card wk-card">
          <div className="wk-head"><div><small className="muted">Week {m.order}</small><h3>{m.title.replace(/^Week \d+\s*[—-]\s*/, "")}</h3></div><b>{m.percent}%</b></div>
          <ProgressBar value={m.percent} label={m.title} />
          {m.lessons.length ? <ul className="lesson-list">{m.lessons.map((l) => <li key={l.id}><span className={`tick ${l.completed ? "on" : ""}`} aria-hidden="true">{l.completed ? "✓" : ""}</span><Link to={`/student/course/week/${m.id}?lesson=${l.id}`}>{l.title}</Link></li>)}</ul>
            : <p className="muted">Lessons for this week are coming soon.</p>}
        </section>))}
    </>
  );
}
