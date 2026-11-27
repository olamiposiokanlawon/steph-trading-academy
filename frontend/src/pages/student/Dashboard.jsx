import { Link } from "react-router-dom";
import Seo from "../../components/Seo";
import Button from "../../components/Button";
import ProgressBar from "../../components/ProgressBar";
import { ErrorState, Loading, Notice } from "../../components/States";
import useAsync from "../../hooks/useAsync";
import { student } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { useSite } from "../../context/SiteContext";

export default function Dashboard() {
  const { user } = useAuth();
  const { settings: s } = useSite();
  const { data, error, loading, reload } = useAsync(() => student.dashboard(), []);
  if (loading) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const first = user.full_name.split(" ")[0];

  if (!data.access) {
    const p = data.payment;
    return (
      <><Seo title="Dashboard" noindex /><h1 className="h2">Welcome, {first}</h1>
        {p?.status === "pending" && p.method === "bank" ? <Notice>We're waiting to confirm your bank transfer (ref <b>{p.reference}</b>). You'll get an email as soon as your access is active.</Notice>
          : p?.status === "pending" ? <Notice>Your payment (ref <b>{p.reference}</b>) is still being confirmed. This can take a few minutes.</Notice>
          : p?.status === "failed" || p?.status === "abandoned" || p?.status === "rejected" ? <Notice kind="error">Your last payment (ref {p.reference}) wasn't completed. You can try again below.</Notice>
          : <Notice>You haven't enrolled yet. Course access starts as soon as your payment is verified.</Notice>}
        <div className="ctas"><Button to="/enrol">{p ? "Pay / try again" : "Enrol Now"}</Button></div></>
    );
  }
  return (
    <>
      <Seo title="Dashboard" noindex />
      <h1 className="h2">Welcome back, {first}</h1>
      <div className="dash-top">
        <div className="card"><small className="muted">Overall progress</small><b className="big">{data.percent}%</b><ProgressBar value={data.percent} /><small className="muted">{data.completed_lessons} of {data.total_lessons} lessons complete</small></div>
        <div className="card"><small className="muted">Up next</small>{data.next ? <><b>{data.next.title}</b><Button to={`/student/course/week/${data.next.module_id}`} size="sm">Continue</Button></> : <p>{data.total_lessons ? "You've completed every lesson. Well done!" : "Lessons are being added. Check back soon."}</p>}</div>
        <div className="card"><small className="muted">Community</small>{s.telegram_url ? <><b>Telegram</b><Button href={s.telegram_url} size="sm" variant="ghost">Join the community</Button></> : <p>The Telegram link will appear here soon.</p>}</div>
      </div>
      <h2 className="h3">My course</h2>
      <div className="week-list">
        {data.modules.map((m) => (
          <Link key={m.id} to={`/student/course/week/${m.id}`} className="wk-row">
            <span className="num">{String(m.order).padStart(2, "0")}</span>
            <span className="wk-t"><b>{m.title}</b><ProgressBar value={m.percent} label={m.title} /></span>
            <span className="muted">{m.lesson_count ? `${m.percent}%` : "Soon"}</span>
          </Link>))}
        {!data.modules.length && <p className="muted">No weeks have been added yet.</p>}
      </div>
    </>
  );
}
