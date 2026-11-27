import { useSearchParams } from "react-router-dom";
import Seo from "../../components/Seo";
import Button from "../../components/Button";
import { useSite } from "../../context/SiteContext";

export default function PaymentFailed() {
  const [q] = useSearchParams();
  const { settings: s } = useSite();
  const cancelled = q.get("s") === "abandoned";
  return (
    <div className="page-narrow wrap center"><Seo title="Payment unsuccessful" noindex />
      <span className="eyebrow">{cancelled ? "Payment cancelled" : "Payment unsuccessful"}</span>
      <h1>{cancelled ? "No payment was taken." : "We couldn't complete your payment."}</h1>
      <p className="lead">Please try again or choose bank transfer. If money left your account, contact us with your reference before paying again.</p>
      {q.get("reference") && <p className="note">Reference: {q.get("reference")}</p>}
      <div className="ctas center"><Button to="/enrol">Try again</Button>{s.contact_email && <Button href={`mailto:${s.contact_email}`} variant="ghost">Contact support</Button>}</div>
    </div>
  );
}
