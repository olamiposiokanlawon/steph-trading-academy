import { Link } from "react-router-dom";
import Button from "./Button";
import Photo from "./Photo";
import Reveal from "./Reveal";
import { useSite } from "../context/SiteContext";
import useEarlyBird from "../hooks/useEarlyBird";
import Countdown from "./Countdown";
import { naira } from "../utils/format";
import { FAQS, FEATURES, INCLUDES, STEPS, WEEKS, RISK } from "../content/copy";

export const Eyebrow = ({ children }) => <span className="eyebrow">{children}</span>;

export function SocialLinks({ settings: s }) {
  const items = [["Instagram", s.instagram_url], ["TikTok", s.tiktok_url], ["YouTube", s.youtube_url], ["X / Twitter", s.x_url], ["Telegram", s.telegram_url]].filter((x) => x[1]);
  if (!items.length) return <p className="note">Social links will appear here once added in Admin → Settings.</p>;
  return <div className="social">{items.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer">{n}</a>)}</div>;
}

export function Stats() {
  const { course } = useSite();
  const items = [[`${course.duration_weeks} Weeks`, "Structured programme"], ["Beginner friendly", "Start from the basics"], ["Practical", "Learn through demonstrations"], ["Community", "Telegram access & support"]];
  return (
    <section className="stats"><div className="wrap stats-grid">
      {items.map(([a, b], i) => <Reveal key={a} delay={i * 70} className="stat"><strong>{a}</strong><span>{b}</span></Reveal>)}
    </div></section>
  );
}

export function Pricing() {
  const { course } = useSite();
  const eb = useEarlyBird(course);
  return (
    <section id="pricing" className="pricing-sec"><div className="wrap">
      <Reveal><Eyebrow>Pricing</Eyebrow><h2>One programme. One clear price.</h2></Reveal>
      <Reveal className="pricing" style={eb.active ? undefined : { gridTemplateColumns: "1fr", maxWidth: 560 }}>
        <div className="main">
          {eb.active && <span className="badge-gold">Early Bird</span>}
          <div className="amt">{naira(eb.price)}</div>
          <Countdown eb={eb} dark />
          <p className="muted-on-dark">{course.title}</p>
          <ul>{INCLUDES.map((i) => <li key={i}>{i}</li>)}</ul>
          <Button to="/enrol" variant="gold">Enrol Now</Button>
          {eb.active && <p className="note-dark">Early-bird pricing applies while the promotion runs.</p>}
        </div>
        {eb.active && <div className="alt">
          <span className="eyebrow">Regular promotional price</span>
          <div className="amt strike">{naira(eb.regularPrice)}</div>
          <p className="note">Pay securely with Paystack (card, transfer, USSD) or by direct bank transfer.</p>
        </div>}
      </Reveal>
    </div></section>
  );
}

export function ProgrammeCards({ detailed = false }) {
  const { course } = useSite();
  const weeks = course.modules?.length ? course.modules.map((m, i) => [m.title.replace(/^Week \d+\s*[—-]\s*/, ""), m.description, m.lessons?.length ? m.lessons : WEEKS[i]?.[2] || []]) : WEEKS;
  return (
    <div className="week-grid">
      {weeks.map(([t, d, l], i) => (
        <Reveal key={t + i} delay={(i % 3) * 80} as="article" className="week-card">
          <span className="wnum">{String(i + 1).padStart(2, "0")}</span>
          <small>Week {i + 1}</small>
          <h3>{t}</h3>
          <p>{d}</p>
          {detailed && <ul>{l.map((x) => <li key={x}>{x}</li>)}</ul>}
        </Reveal>
      ))}
    </div>
  );
}

export function Timeline() {
  return (
    <ol className="timeline">
      {WEEKS.map(([t], i) => <Reveal as="li" key={t} delay={i * 60}><span className="dot" /><small>Week {i + 1}</small><b>{t}</b></Reveal>)}
    </ol>
  );
}

export function FeatureCards() {
  return <div className="feat-grid">{FEATURES.map(([t, d], i) => <Reveal key={t} delay={(i % 4) * 70} className="feat"><span className="fi">{String(i + 1).padStart(2, "0")}</span><h3>{t}</h3><p>{d}</p></Reveal>)}</div>;
}

export function Steps() {
  return <div className="steps">{STEPS.map(([t, d], i) => <Reveal key={t} delay={i * 80}><span className="num">0{i + 1}</span><h3>{t}</h3><p>{d}</p></Reveal>)}</div>;
}

export function Testimonials() {
  const { testimonials } = useSite();
  return (
    <section className="tsec"><div className="wrap">
      <Reveal><Eyebrow>Student voices</Eyebrow><h2>In their words.</h2></Reveal>
      {testimonials.length ? (
        <div className="tgrid">{testimonials.map((t) => (
          <Reveal as="figure" key={t.id} className="t">
            <blockquote>“{t.text}”</blockquote>
            <figcaption>{t.photo && <img src={t.photo} alt="" loading="lazy" />}<span><b>{t.name}</b>{t.context && <small>{t.context}</small>}</span></figcaption>
          </Reveal>))}</div>
      ) : <div className="placeholder"><b>Testimonials coming soon.</b><br />Real student testimonials appear here once added in Admin → Testimonials.</div>}
    </div></section>
  );
}

export function Faq({ limit }) {
  return (
    <div className="faq">{FAQS.slice(0, limit || FAQS.length).map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
  );
}

export function CtaBanner() {
  const { settings: s, course } = useSite();
  const eb = useEarlyBird(course);
  return (
    <section className="cta-banner"><div className="wrap cta-grid">
      <Reveal className="cta-copy">
        <Eyebrow>Ready when you are</Eyebrow>
        <h2>Start learning forex the clear, structured way.</h2>
        <p>Join {s.founder_name} and a community of learners for six weeks of lessons, demonstrations and guidance.</p>
        <div className="ctas"><Button to="/enrol" variant="gold">Enrol Now — {naira(eb.price)}</Button><Button to="/course" variant="ghost-light">Explore the Programme</Button></div>
      </Reveal>
      <Photo className="cta-photo" src={s.band_image || s.hero_image} label={`${s.founder_name} — banner photo`} alt={`${s.founder_name}, founder of ${s.brand_name}`} />
    </div></section>
  );
}

export function FounderBlock() {
  const { settings: s } = useSite();
  return (
    <section id="about" className="founder"><div className="wrap founder-grid">
      <Reveal className="founder-img"><Photo src={s.about_image} label={`${s.founder_name} — portrait`} alt={`${s.founder_name}, founder of ${s.brand_name}`} /><span className="founder-tag">Founder · Creator</span></Reveal>
      <Reveal className="founder-copy">
        <Eyebrow>The founder</Eyebrow><h2>Meet {s.founder_name}</h2>
        <p>I’m {s.founder_name}, the founder of {s.brand_name}. My goal is to make forex trading easier to understand and accessible to individuals who want to learn how the financial markets work.</p>
        <p>Through the academy, I aim to provide structured training, practical guidance and a supportive learning environment.</p>
        {s.founder_quote && <blockquote>{s.founder_quote}</blockquote>}
        <SocialLinks settings={s} />
        <p><Link className="btn ghost sm" to="/about">Read more about {s.founder_name}</Link></p>
      </Reveal>
    </div></section>
  );
}

export const RiskNote = () => <div className="risk"><div className="wrap"><h3>Risk disclaimer</h3><p>{RISK}</p></div></div>;
