import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { payments } from "../../services/api";
import { Loading } from "../../components/States";
import Seo from "../../components/Seo";
import Button from "../../components/Button";
import { useAuth } from "../../context/AuthContext";

/** Paystack redirects here. Success is decided ONLY by the server's verification, never by this URL. */
export default function PaymentCallback() {
  const [q] = useSearchParams();
  const ref = q.get("reference") || q.get("trxref");
  const { user, loading: authLoading, refresh } = useAuth();
  const [state, setState] = useState({ status: "checking" });
  const tries = useRef(0);

  const check = useCallback(async () => {
    try {
      const r = await payments.verify(ref);
      if (r.status === "pending" && tries.current < 6) { tries.current += 1; setTimeout(check, 3000); return; }
      if (r.status === "success") await refresh();
      setState(r);
    } catch (e) { setState({ status: "error", message: e.message }); }
  }, [ref, refresh]);

  useEffect(() => { if (ref && user) check(); }, [ref, user, check]);

  if (authLoading) return <Loading />;
  if (!ref) return <Navigate to="/enrol" replace />;
  if (!user) return <Navigate to="/student/login" state={{ from: `/payment/callback?reference=${ref}` }} replace />;
  if (state.status === "success") return <Navigate to={`/payment/success?reference=${ref}`} replace />;
  if (["failed", "abandoned"].includes(state.status)) return <Navigate to={`/payment/failed?reference=${ref}&s=${state.status}`} replace />;
  return (
    <div className="page-narrow wrap"><Seo title="Confirming payment" noindex />
      {state.status === "checking" || state.status === "pending" ? <Loading label="Confirming your payment with Paystack…" /> : (
        <div className="state" role="alert"><h3>We couldn't confirm your payment yet</h3>
          <p className="muted">{state.message || "If money left your account, don't pay again. It can take a few minutes to confirm."} Your reference is <b>{ref}</b>.</p>
          <Button size="sm" onClick={() => { tries.current = 0; setState({ status: "checking" }); check(); }}>Check again</Button></div>)}
    </div>
  );
}
