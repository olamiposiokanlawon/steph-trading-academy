import { Link } from "react-router-dom";

export const Loading = ({ label = "Loading…" }) => (
  <div className="state" role="status" aria-live="polite"><span className="spinner" aria-hidden="true" /><p className="muted">{label}</p></div>
);
export const ErrorState = ({ error, onRetry, title = "Something went wrong" }) => (
  <div className="state" role="alert">
    <h3>{title}</h3>
    <p className="muted">{error?.message || "Please try again."}</p>
    {onRetry && <button className="btn sm" onClick={onRetry}>Try again</button>}
  </div>
);
export const Empty = ({ title, children, action }) => (
  <div className="state empty"><h3>{title}</h3><p className="muted">{children}</p>{action}</div>
);
export const Notice = ({ kind = "info", children }) => (
  <div className={`notice ${kind}`} role={kind === "error" ? "alert" : "status"}>{children}</div>
);
export const NotFoundLink = () => <Link className="btn" to="/">Back to home</Link>;
