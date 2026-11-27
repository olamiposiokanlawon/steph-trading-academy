import { useState } from "react";
import { Empty, ErrorState, Loading, Notice } from "../../components/States";
import useAsync from "../../hooks/useAsync";
import { admin } from "../../services/api";
import { dateTime, naira } from "../../utils/format";

export default function Payments() {
  const [f, setF] = useState({ search: "", status: "", method: "" });
  const [page, setPage] = useState(1);
  const [msg, setMsg] = useState(null);
  const { data, error, loading, reload } = useAsync(() => admin.get("payments", { ...f, page }), [f, page]);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setPage(1); };

  async function act(p, a) {
    if (!window.confirm(a === "confirm" ? `Confirm ${naira(p.amount)} from ${p.student}? This activates their access.` : "Reject this transfer?")) return;
    setMsg(null);
    try { await admin.action("payments", p.id, a); reload(); } catch (e) { setMsg(e.message); }
  }
  return (
    <><h1 className="h2">Payments</h1>
      <div className="toolbar">
        <input type="search" placeholder="Search reference, name, email" value={f.search} onChange={set("search")} aria-label="Search payments" />
        <select value={f.status} onChange={set("status")} aria-label="Status"><option value="">All statuses</option>{["pending", "success", "failed", "abandoned", "rejected"].map((s) => <option key={s}>{s}</option>)}</select>
        <select value={f.method} onChange={set("method")} aria-label="Method"><option value="">All methods</option><option value="paystack">Paystack</option><option value="bank">Bank transfer</option></select>
      </div>
      {msg && <Notice kind="error">{msg}</Notice>}
      {loading ? <Loading /> : error ? <ErrorState error={error} onRetry={reload} /> : !data.results.length ? <Empty title="No payments found">Payments will appear here.</Empty> : (
        <><div className="table-wrap"><table><thead><tr><th>Reference</th><th>Student</th><th>Amount</th><th>Method</th><th>Status</th><th>Date</th><th /></tr></thead>
          <tbody>{data.results.map((p) => <tr key={p.id}><td>{p.reference}{p.flag && <><br /><span className="pill failed">{p.flag.replace("_", " ")}</span></>}</td>
            <td>{p.student}<br /><small className="muted">{p.email}</small></td><td>{naira(p.amount)}</td><td>{p.method}{p.channel ? ` (${p.channel})` : ""}</td>
            <td><span className={`pill ${p.status}`}>{p.status}</span>{p.failure_reason && <><br /><small className="muted">{p.failure_reason}</small></>}</td><td>{dateTime(p.created_at)}</td>
            <td className="nowrap">{p.method === "bank" && p.status === "pending" && <><button className="btn sm" onClick={() => act(p, "confirm")}>Confirm</button> <button className="btn ghost sm" onClick={() => act(p, "reject")}>Reject</button></>}</td></tr>)}</tbody></table></div>
          <div className="pager"><button className="btn ghost sm" disabled={!data.previous} onClick={() => setPage(page - 1)}>Previous</button><span>{data.count} payments</span><button className="btn ghost sm" disabled={!data.next} onClick={() => setPage(page + 1)}>Next</button></div></>)}
    </>
  );
}
