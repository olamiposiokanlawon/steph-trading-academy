import { ErrorState, Loading } from "../../components/States";
import useAsync from "../../hooks/useAsync";
import { admin, CROSS_SITE_API } from "../../services/api";

export default function Diagnostics() {
  const { data, error, loading, reload } = useAsync(() => admin.get("diagnostics"), []);
  if (loading) return <Loading label="Running checks…" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const rows = [
    { name: "Browser → API path", status: CROSS_SITE_API ? "problem" : "ok", detail: `page origin ${window.location.origin}; API calls go to ${CROSS_SITE_API ? "a different site (VITE_API_URL)" : "the same origin (/api)"}`,
      fix: "Remove VITE_API_URL, add the /api/* rewrite on the static site, redeploy it." },
    ...data.checks,
  ];
  return (
    <><h1 className="h2">System check</h1>
      <p className="muted">Secret-free checks of the live deployment. Fix anything marked “problem”, then re-run.</p>
      <p className={`notice ${rows.every((r) => r.status === "ok") ? "info" : "error"}`}>{rows.every((r) => r.status === "ok") ? "Everything looks healthy." : `${rows.filter((r) => r.status !== "ok").length} problem(s) found.`}</p>
      <div className="table-wrap"><table><thead><tr><th>Check</th><th>Result</th><th>Details</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.name}><td>{r.name}</td><td><span className={`pill ${r.status === "ok" ? "success" : "failed"}`}>{r.status}</span></td>
          <td className="small">{r.detail}{r.fix && <><br /><b>Fix:</b> {r.fix}</>}</td></tr>)}</tbody></table></div>
      <p><button className="btn ghost sm" onClick={reload}>Re-run checks</button></p></>
  );
}
