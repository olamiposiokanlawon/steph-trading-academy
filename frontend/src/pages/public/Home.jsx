import Seo from "../../components/Seo";
import Button from "../../components/Button";
import Photo from "../../components/Photo";
import Reveal from "../../components/Reveal";
import { useSite } from "../../context/SiteContext";
import { naira } from "../../utils/format";
import useEarlyBird from "../../hooks/useEarlyBird";
import Countdown from "../../components/Countdown";
import YouTubeEmbed from "../../components/YouTubeEmbed";

// Paste the YouTube link (watch, youtu.be, shorts or embed URL) between the quotes. Empty = the video section is hidden.
const PROMO_VIDEO_URL = "https://youtu.be/9WreKXrA9zA?si=MBVF0OjbcegN4gI4";
import { Eyebrow, Stats, ProgrammeCards, FeatureCards, Steps, Testimonials, Pricing, Accomplishments, Services, Faq, CtaBanner, FounderBlock, RiskNote } from "../../components/sections";
export default function Home() {
  const { settings: s, course } = useSite();
  const eb = useEarlyBird(course);
  return (
    <>
      <Seo title="" path="/" description="A structured 6-week forex training programme by Steph. Learn the fundamentals, MT5, chart reading and risk management." image={s.hero_image}
        jsonLd={{ "@context": "https://schema.org", "@type": "Course", name: course.title, description: course.description, provider: { "@type": "Organization", name: s.brand_name } }} />
      <section className="hero"><div className="wrap hero-grid">
        <div className="hero-copy">
          <Eyebrow>{s.brand_name}</Eyebrow>
          <h1>6 Weeks to Understanding the Forex Market</h1>
          <p className="lead">Learn the fundamentals of forex trading, understand market movements, develop practical trading skills and trade with greater confidence.</p>
          <div className="price-line">
            <strong>{naira(eb.price)}</strong>{eb.active && <span className="badge">Early-Bird</span>}
            {eb.active && <s>Regular promotional price: {naira(eb.regularPrice)}</s>}
          </div>
          <Countdown eb={eb} />
          <div className="ctas"><Button to="/enrol">Enrol Now</Button><Button to="/course" variant="ghost">See What You'll Learn</Button></div>
        </div>
        <div className="hero-media">
          <Photo className="hero-photo" src={s.hero_image} eager label={`${s.founder_name} — hero portrait`} alt={`${s.founder_name}, founder of ${s.brand_name}`}>
            <figcaption className="tag">{s.founder_name} · Founder</figcaption>
          </Photo>
          <div className="hero-card"><small>Programme</small><b>{course.duration_weeks} weeks</b><span>Beginner friendly</span></div>
        </div>
      </div></section>

      <Stats />

      <section className="intro"><div className="wrap">
        <Reveal><Eyebrow>Welcome</Eyebrow><h2>Learn forex without feeling overwhelmed.</h2>
          <p className="muted">{s.brand_name} was created to make forex easier to understand for beginners through structured lessons, practical demonstrations, trading guidance and ongoing support.</p></Reveal>
      </div></section>

      {PROMO_VIDEO_URL && (
        <section className="video-sec"><div className="wrap"><Reveal className="video-wrap">
          <Eyebrow>Watch</Eyebrow><h2>See what the programme is about.</h2>
          <YouTubeEmbed url={PROMO_VIDEO_URL} title={`${s.brand_name} introduction`} />
        </Reveal></div></section>
      )}

      <FounderBlock />
      <Accomplishments />

      <section className="prog-sec"><div className="wrap">
        <Reveal className="sec-head"><Eyebrow>The programme</Eyebrow><h2>Six weeks, one clear path.</h2><p className="muted">Each week builds on the last, from first principles to risk and mindset.</p></Reveal>
        <ProgrammeCards />
        <p className="center"><Button to="/course" variant="ghost">View the full curriculum</Button></p>
      </div></section>

      <section className="dark how"><div className="wrap"><Reveal><Eyebrow>How it works</Eyebrow><h2>Simple from the start.</h2></Reveal><Steps /></div></section>

      <section><div className="wrap"><Reveal className="sec-head"><Eyebrow>What you'll get</Eyebrow><h2>Everything in one place.</h2></Reveal><FeatureCards /></div></section>

      <Testimonials />
      <Pricing />
      <Services />
      <section id="faq" className="faq-sec"><div className="wrap"><Reveal><Eyebrow>FAQs</Eyebrow><h2>Good questions.</h2></Reveal><Faq /></div></section>
      <CtaBanner />
      <RiskNote />
    </>
  );
}
