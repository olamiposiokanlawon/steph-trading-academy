import { useEffect, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import Seo from "../../components/Seo";
import Button from "../../components/Button";
import { Loading } from "../../components/States";
import { payments } from "../../services/api";

export default function PaymentSuccess() {
  const [q] = useSearchParams();
  const ref = q.get("reference");
  const [ok, setOk] = useState(null);
  useEffect(() => { if (ref) payments.verify(ref).then((r) => setOk(r.status === "success"), () => setOk(false)); }, [ref]);
  if (!ref || ok === false) return <Navigate to="/payment/failed" replace />;
  if (ok === null) return <Loading />;
  return (
    <div className="page-narrow wrap center"><Seo title="Payment successful" noindex />
      <span className="eyebrow">Payment confirmed</span><h1>Welcome to the academy.</h1>
      <p className="lead">Your payment was verified and your access is active. We've emailed a confirmation to you.</p>
      <p className="note">Reference: {ref}</p>
      <div className="ctas center"><Button to="/student/dashboard">Go to my course</Button></div>
    </div>
  );
}
