import { useState } from "react";
import Modal from "../../components/Modal";
import { Empty, ErrorState, Loading, Notice } from "../../components/States";
import useAsync from "../../hooks/useAsync";
import { admin } from "../../services/api";
import { date, dateTime, naira } from "../../utils/format";

export default function Students() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState(null);
  const [msg, setMsg] = useState(null);
  const { data, error, loading, reload } = useAsync(() => admin.get("students", { search, status, page }), [search, status, page]);

  async function open(id) { try { setSel(await admin.get(`students/${id}`)); } catch (e) { setMsg(e.message); } }
  async function toggle(s, active) {
    try { setSel(await admin.action("students", s.id, "access", { active })); reload(); } catch (e) { setMsg(e.message); }
  }
  return (
    <><h1 className="h2">Students</h1>
      <div className="toolbar">
        <input type="search" placeholder="Search name or email" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Search students" />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status">
          <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="none">Not enrolled</option></select>
      </div>
      {msg && <Notice kind="error">{msg}</Notice>}
      {loading ? <Loading /> : error ? <ErrorState error={error} onRetry={reload} /> : !data.results.length ? <Empty title="No students found">Try a different search.</Empty> : (
        <><div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Access</th><th>Progress</th><th>Joined</th><th /></tr></thead>
          <tbody>{data.results.map((s) => <tr key={s.id}><td>{s.full_name}</td><td>{s.email}</td><td><span className={`pill ${s.enrollment_status}`}>{s.enrollment_status}</span></td><td>{s.progress}%</td><td>{date(s.date_joined)}</td>
            <td><button className="btn ghost sm" onClick={() => open(s.id)}>View</button></td></tr>)}</tbody></table></div>
          <div className="pager"><button className="btn ghost sm" disabled={!data.previous} onClick={() => setPage(page - 1)}>Previous</button><span>{data.count} students</span><button className="btn ghost sm" disabled={!data.next} onClick={() => setPage(page + 1)}>Next</button></div></>)}
      {sel && <Modal title={sel.full_name} onClose={() => setSel(null)}>
        <p>{sel.email}{sel.phone ? ` · ${sel.phone}` : ""}<br />Joined {date(sel.date_joined)} · Progress {sel.progress}%</p>
        <p>Course access: <span className={`pill ${sel.enrollment_status}`}>{sel.enrollment_status}</span></p>
        <div className="ctas">{sel.enrollment_status === "active" ? <button className="btn ghost sm" onClick={() => toggle(sel, false)}>Deactivate access</button> : <button className="btn sm" onClick={() => toggle(sel, true)}>Activate access</button>}</div>
        <h4>Payments</h4>{sel.payments.length ? sel.payments.map((p) => <p key={p.reference} className="small">{p.reference} · {naira(p.amount)} · {p.method} · <span className={`pill ${p.status}`}>{p.status}</span> · {dateTime(p.created_at)}</p>) : <p className="muted">No payments.</p>}
      </Modal>}
    </>
  );
}
