import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { site as siteApi } from "../services/api";
import { DEFAULT_SITE, FALLBACK_COURSE } from "../content/copy";

const Ctx = createContext(null);
export const useSite = () => useContext(Ctx);

export function SiteProvider({ children }) {
  const [data, setData] = useState(DEFAULT_SITE);
  const [error, setError] = useState(null);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try { const d = await siteApi.get(); if (!d || !d.settings) throw new Error("bad site response"); setData(d); setError(null); } catch (e) { setError(e); } finally { setLoaded(true); }
  }, []);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {  // brand colours from the admin panel drive the CSS variables
    const s = data?.settings || DEFAULT_SITE.settings, r = document.documentElement.style;
    r.setProperty("--bg", s.color_bg); r.setProperty("--ink", s.color_ink);
    r.setProperty("--accent", s.color_accent); r.setProperty("--dark", s.color_dark);
  }, [data]);

  const value = useMemo(() => ({
    settings: data?.settings || DEFAULT_SITE.settings, course: data?.course || FALLBACK_COURSE, testimonials: data?.testimonials || [],
    error, loaded, reload: load, enrolmentOpen: !(loaded && !error && !data?.course),
    accomplishments: data?.accomplishments || [], services: data?.services || [],
  }), [data, error, loaded, load]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
