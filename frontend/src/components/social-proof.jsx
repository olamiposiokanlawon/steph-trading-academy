import { useState } from "react";
import Reveal from "./Reveal";
import Modal from "./Modal";
import { useSite } from "../context/SiteContext";
import { money } from "../utils/format";

const Eyebrow = ({ children }) => <span className="eyebrow">{children}</span>;

/* ---------- Testimonials: review text and/or a proof screenshot with a caption ---------- */
function ReviewCard({ t, i }) {
  const [failed, setFailed] = useState(false);   // screenshot failed to load -> fall back to text only
  const [open, setOpen] = useState(false);
  const alt = `Review screenshot from ${t.name}${t.proof_caption ? `: ${t.proof_caption}` : ""}`;
  return (
    <>
      <Reveal as="figure" delay={(i % 3) * 70} className="proof-card">
        {t.proof_image && !failed && (
          <button type="button" className="proof-img" onClick={() => setOpen(true)} aria-label={`View full size. ${alt}`}>
            <img src={t.proof_image} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)} />
            <span aria-hidden="true">Tap to enlarge</span>
          </button>
        )}
        {t.proof_image && failed && !t.text && <p className="proof-missing">This screenshot is unavailable right now.</p>}
        {t.proof_caption && <p className="proof-cap">{t.proof_caption}</p>}
        {t.text && <blockquote>“{t.text}”</blockquote>}
        <figcaption>
          {t.photo && <img className="av" src={t.photo} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = "none"; }} />}
          <span><b>{t.name}</b>{t.context && <small>{t.context}</small>}</span>
        </figcaption>
      </Reveal>
      {open && <Modal title={t.name} onClose={() => setOpen(false)} wide><img className="proof-full" src={t.proof_image} alt={alt} /></Modal>}
    </>
  );
}

export function Testimonials() {
  const { testimonials } = useSite();
  return (
    <section className="tsec"><div className="wrap">
      <Reveal><Eyebrow>Student voices</Eyebrow><h2>In their words.</h2></Reveal>
      {testimonials.length
        ? <div className="proof-grid">{testimonials.map((t, i) => <ReviewCard key={t.id} t={t} i={i} />)}</div>
        : <div className="placeholder"><b>Testimonials coming soon.</b><br />Real student testimonials appear here once added in Admin → Testimonials.</div>}
    </div></section>
  );
}

/* ---------- Accomplishments: photo + caption grid (hidden until the owner adds verified items) ---------- */
function Tile({ a, i }) {
  const [failed, setFailed] = useState(false);
  return (
    <Reveal as="figure" delay={(i % 4) * 60} className="acc-tile">
      {a.image && !failed
        ? <img src={a.image} alt={a.title} loading="lazy" decoding="async" onError={() => setFailed(true)} />
        : <div className="acc-fallback" role="img" aria-label={a.title} />}
      <figcaption>{a.title}</figcaption>
    </Reveal>
  );
}

export function Accomplishments() {
  const { accomplishments, settings: s } = useSite();
  if (!accomplishments.length) return null;
  return (
    <section className="acc-sec"><div className="wrap">
      <Reveal className="sec-head"><Eyebrow>Accomplishments</Eyebrow><h2>Highlights from {s.founder_name}.</h2></Reveal>
      <div className="acc-grid">{accomplishments.map((a, i) => <Tile key={a.id} a={a} i={i} />)}</div>
    </div></section>
  );
}

/* ---------- Classes & mentorship pricing (NGN and USD), driven by Admin > Pricing options ---------- */
function bookingLink(s, o) {
  const text = `Hi ${s.founder_name}, I'd like to book: ${o.name} (${money(o.price, o.currency)} ${o.currency}).`;
  const wa = (s.whatsapp || "").replace(/\D/g, "");
  if (wa) return `https://wa.me/${wa}?text=${encodeURIComponent(text)}`;
  if (s.contact_email) return `mailto:${s.contact_email}?subject=${encodeURIComponent(o.name)}&body=${encodeURIComponent(text)}`;
  return null;
}

export function Services() {
  const { services, settings: s } = useSite();
  if (!services.length) return null;
  return (
    <section id="services" className="svc-sec"><div className="wrap">
      <Reveal className="sec-head"><Eyebrow>Work with {s.founder_name}</Eyebrow><h2>Classes &amp; mentorship.</h2>
        <p className="muted">Personal options beyond the 6-week programme. Message {s.founder_name} to book.</p></Reveal>
      <div className="svc-grid">
        {services.map((o, i) => {
          const href = bookingLink(s, o);
          return (
            <Reveal key={o.id} as="article" delay={i * 80} className="svc-card">
              {o.note && <span className="badge">{o.note}</span>}
              <h3>{o.name}</h3>
              <div className="svc-price"><strong>{money(o.price, o.currency)}</strong><small>{o.currency}</small></div>
              {o.description && <p>{o.description}</p>}
              {href ? <a className="btn ghost sm" href={href} target="_blank" rel="noopener noreferrer">Message to book</a>
                : <p className="note">Contact details coming soon.</p>}
            </Reveal>
          );
        })}
      </div>
    </div></section>
  );
}
