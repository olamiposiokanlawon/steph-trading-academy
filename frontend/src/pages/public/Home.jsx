import Seo from "../../components/Seo";
import Button from "../../components/Button";
import Photo from "../../components/Photo";
import Reveal from "../../components/Reveal";
import { useSite } from "../../context/SiteContext";
import { naira } from "../../utils/format";
import { Eyebrow, Stats, ProgrammeCards, FeatureCards, Steps, Testimonials, Pricing, Faq, CtaBanner, FounderBlock, RiskNote } from "../../components/sections";

export default function Home() {
  const { settings: s, course } = useSite();
  return (
    <>
      <Seo title="" path="/" description="A structured 6-week forex training programme by Steph. Learn the fundamentals, MT5, chart reading and risk management. Early-bird ₦30,000." image={s.hero_image}
        jsonLd={{ "@context": "https://schema.org", "@type": "Course", name: course.title, description: course.description, provider: { "@type": "Organization", name: s.brand_name } }} />
      <section className="hero"><div className="wrap hero-grid">
        <div className="hero-copy">
          <Eyebrow>{s.brand_name}</Eyebrow>
          <h1>6 Weeks to Understanding the Forex Market</h1>
          <p className="lead">Learn the fundamentals of forex trading, understand market movements, develop practical trading skills and trade with greater confidence.</p>
          <div className="price-line">
            <strong>{naira(course.price)}</strong>{course.promo_active && <span className="badge">Early-Bird</span>}
            {course.promo_active && <s>Regular promotional price: {naira(course.regular_price)}</s>}
          </div>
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

      <FounderBlock />

      <section className="prog-sec"><div className="wrap">
        <Reveal className="sec-head"><Eyebrow>The programme</Eyebrow><h2>Six weeks, one clear path.</h2><p className="muted">Each week builds on the last, from first principles to risk and mindset.</p></Reveal>
        <ProgrammeCards />
        <p className="center"><Button to="/course" variant="ghost">View the full curriculum</Button></p>
      </div></section>

      <section className="dark how"><div className="wrap"><Reveal><Eyebrow>How it works</Eyebrow><h2>Simple from the start.</h2></Reveal><Steps /></div></section>

      <section><div className="wrap"><Reveal className="sec-head"><Eyebrow>What you'll get</Eyebrow><h2>Everything in one place.</h2></Reveal><FeatureCards /></div></section>

      <Testimonials />
      <Pricing />
      <section id="faq" className="faq-sec"><div className="wrap"><Reveal><Eyebrow>FAQs</Eyebrow><h2>Good questions.</h2></Reveal><Faq /></div></section>
      <CtaBanner />
      <RiskNote />
    </>
  );
}
