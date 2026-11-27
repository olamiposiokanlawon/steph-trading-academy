import { useEffect, useState } from "react";
import Field from "../../components/Field";
import { ErrorState, Loading, Notice } from "../../components/States";
import { admin } from "../../services/api";
import { useSite } from "../../context/SiteContext";

const IMAGES = [["logo", "Logo"], ["hero_image", "Hero portrait"], ["about_image", "About / founder portrait"], ["band_image", "Banner / CTA photo"]];
const TEXT = [["brand_name", "Brand name"], ["founder_name", "Founder name"], ["founder_quote", "Founder quote (optional)"], ["instagram_url", "Instagram URL"], ["tiktok_url", "TikTok URL"], ["youtube_url", "YouTube URL"], ["x_url", "X / Twitter URL"],
  ["telegram_url", "Telegram community link"], ["whatsapp", "WhatsApp number"], ["contact_email", "Contact email"], ["bank_name", "Bank name"], ["bank_account_name", "Bank account name"], ["bank_account_number", "Bank account number"]];
const COLORS = [["color_bg", "Background"], ["color_ink", "Text"], ["color_accent", "Accent"], ["color_dark", "Dark sections"]];

export default function Settings() {
  const site = useSite();
  const [f, setF] = useState(null);
  const [files, setFiles] = useState({});
  const [err, setErr] = useState(null);
  const [m, setM] = useState(null);
  const load = () => admin.settings().then(setF, setErr);
  useEffect(() => { load(); }, []);
  if (err && !f) return <ErrorState error={err} onRetry={load} />;
  if (!f) return <Loading />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function save(e) {
    e.preventDefault(); setM(null);
    const obj = {};
    [...TEXT, ...COLORS].forEach(([k]) => { obj[k] = f[k] ?? ""; });
    Object.entries(files).forEach(([k, v]) => { if (v) obj[k] = v; });
    try { setF(await admin.saveSettings(obj)); setFiles({}); setM({ ok: "Settings saved." }); site.reload(); } catch (x) { setM({ err: x }); }
  }
  const er = m?.err?.fields || {};
  return (
    <><h1 className="h2">Academy settings</h1>
      <form onSubmit={save} className="card">
        <h3>Photos & logo</h3>
        <div className="grid2">{IMAGES.map(([k, l]) => <div key={k}>
          <Field label={l} type="file" accept="image/*" onChange={(e) => setFiles({ ...files, [k]: e.target.files[0] })} error={er[k]} />
          {f[k] && !files[k] && <img className="thumb" src={f[k]} alt={`${l} current`} />}</div>)}</div>
        <h3>Brand colours</h3>
        <div className="grid4">{COLORS.map(([k, l]) => <Field key={k} label={l} type="color" value={f[k]} onChange={set(k)} error={er[k]} />)}</div>
        <h3>Details & links</h3>
        <div className="grid2">{TEXT.map(([k, l]) => <Field key={k} label={l} value={f[k] ?? ""} onChange={set(k)} error={er[k]} />)}</div>
        <p className="note">Prices and the early-bird switch are on the Course page.</p>
        {m?.ok && <Notice>{m.ok}</Notice>}{m?.err && !Object.keys(er).length && <Notice kind="error">{m.err.message}</Notice>}
        <button className="btn">Save settings</button>
      </form></>
  );
}
