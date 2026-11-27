import { useEffect } from "react";
import { SITE_URL } from "../utils/format";

const setMeta = (sel, attr, key, value) => {
  let el = document.head.querySelector(sel);
  if (!el) { el = document.createElement("meta"); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute("content", value);
};

export default function Seo({ title, description, path = "", image, noindex = false, jsonLd }) {
  useEffect(() => {
    const full = title ? `${title} | Steph Trading Academy` : "Steph Trading Academy — 6 Weeks Forex Trading Training";
    document.title = full;
    const url = SITE_URL + path;
    if (description) setMeta('meta[name="description"]', "name", "description", description);
    setMeta('meta[property="og:title"]', "property", "og:title", full);
    setMeta('meta[property="og:url"]', "property", "og:url", url);
    if (description) setMeta('meta[property="og:description"]', "property", "og:description", description);
    if (image) { setMeta('meta[property="og:image"]', "property", "og:image", image); setMeta('meta[name="twitter:image"]', "name", "twitter:image", image); }
    setMeta('meta[name="twitter:card"]', "name", "twitter:card", "summary_large_image");
    setMeta('meta[name="twitter:title"]', "name", "twitter:title", full);
    setMeta('meta[name="robots"]', "name", "robots", noindex ? "noindex,nofollow" : "index,follow");
    let link = document.head.querySelector('link[rel="canonical"]');
    if (!link) { link = document.createElement("link"); link.rel = "canonical"; document.head.appendChild(link); }
    link.href = url;
    let ld = document.getElementById("ld-json");
    if (jsonLd) {
      if (!ld) { ld = document.createElement("script"); ld.id = "ld-json"; ld.type = "application/ld+json"; document.head.appendChild(ld); }
      ld.textContent = JSON.stringify(jsonLd);
    } else if (ld) ld.remove();
  }, [title, description, path, image, noindex, jsonLd]);
  return null;
}
