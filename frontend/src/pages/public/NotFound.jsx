import Seo from "../../components/Seo";
import Button from "../../components/Button";

export default function NotFound() {
  return <div className="page-narrow wrap center"><Seo title="Page not found" noindex /><span className="eyebrow">404</span><h1>We couldn't find that page.</h1><p className="ctas center"><Button to="/">Back to home</Button></p></div>;
}
