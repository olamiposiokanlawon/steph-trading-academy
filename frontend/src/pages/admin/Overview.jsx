import { Link } from "react-router-dom";
import { ErrorState, Loading } from "../../components/States";
import useAsync from "../../hooks/useAsync";
import { admin } from "../../services/api";
import { dateTime, naira } from "../../utils/format";

export default function Overview() {
  const { data: d, error, loading, reload } = useAsync(() => admin.get("dashboard"), []);
  if (loading) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const stats = [["Students", d.students], ["Active access", d.active_students], ["Pending transfers", d.pending_transfers], ["Needs review", d.needs_review], ["Revenue", naira(d.revenue)]];
  return (
    <><h1 className="h2">Overview</h1>
      <div className="stat-cards">{stats.map(([a, b]) => <div className="card" key={a}><small className="muted">{a}</small><b className="big">{b}</b></div>)}</div>
      {d.pending_transfers > 0 && <p className="notice info">{d.pending_transfers} bank transfer(s) are waiting. <Link to="/admin/payments">Review payments</Link></p>}
      <h2 className="h3">Recent payments</h2>
      <div className="table-wrap"><table><thead><tr><th>Reference</th><th>Student</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
        <tbody>{d.recent_payments.map((p) => <tr key={p.id}><td>{p.reference}</td><td>{p.student}</td><td>{naira(p.amount)}</td><td><span className={`pill ${p.status}`}>{p.status}</span></td><td>{dateTime(p.created_at)}</td></tr>)}
          {!d.recent_payments.length && <tr><td colSpan="5" className="muted">No payments yet.</td></tr>}</tbody></table></div></>
  );
}
