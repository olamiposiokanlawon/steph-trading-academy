import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Loading } from "./States";

/** The real enforcement is on the server (every API call is permission-checked). This only decides what the UI shows. */
export default function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Loading label="Checking your session…" />;
  if (!user) return <Navigate to={role === "admin" ? "/admin/login" : "/student/login"} state={{ from: loc.pathname }} replace />;
  if (role === "admin" && user.role !== "admin") {
    return (
      <div className="state" role="alert"><h3>Access denied</h3><p className="muted">This area is for academy administrators only.</p>
        <a className="btn sm" href="/student/dashboard">Go to my dashboard</a></div>
    );
  }
  return children;
}
