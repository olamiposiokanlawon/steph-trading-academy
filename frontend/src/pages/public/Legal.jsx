import { Navigate, useParams } from "react-router-dom";
import Seo from "../../components/Seo";
import { LEGAL } from "../../content/copy";

export default function Legal() {
  const { slug } = useParams();
  const page = LEGAL[slug];
  if (!page) return <Navigate to="/404" replace />;
  return <div className="page-narrow wrap"><Seo title={page[0]} path={`/legal/${slug}`} /><h1 className="h2">{page[0]}</h1><p>{page[1]}</p></div>;
}
