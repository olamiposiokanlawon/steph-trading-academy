import Seo from "../../components/Seo";
import Button from "../../components/Button";
import Reveal from "../../components/Reveal";
import { useSite } from "../../context/SiteContext";
import { INCLUDES } from "../../content/copy";
import { Eyebrow, ProgrammeCards, Timeline, FeatureCards, Services, Steps, Pricing, Faq, CtaBanner, RiskNote } from "../../components/sections";

export default function Course() {
  const { course } = useSite();
  return (
    <>
      <Seo title="The Programme" path="/course" description="Week-by-week breakdown of the 6 Weeks Forex Trading Training: introduction, broker setup, MT5, currency pairs, chart reading and risk management." />
      <section className="page-hero"><div className="wrap">
        <Eyebrow>The programme</Eyebrow><h1>{course.title}</h1><p className="lead">{course.description}</p>
        <div className="ctas"><Button to="/enrol">Enrol Now</Button><Button href="#curriculum" variant="ghost" target="_self" rel="">View curriculum</Button></div>
      </div></section>
      <section className="tl-sec"><div className="wrap"><Timeline /></div></section>
      <section id="curriculum"><div className="wrap">
        <Reveal className="sec-head"><Eyebrow>Curriculum</Eyebrow><h2>What you'll learn, week by week.</h2></Reveal>
        <ProgrammeCards detailed />
        <Reveal className="includes"><h3>Every student receives</h3><ul>{INCLUDES.map((i) => <li key={i}>{i}</li>)}</ul></Reveal>
      </div></section>
      <section className="dark how"><div className="wrap"><Reveal><Eyebrow>How it works</Eyebrow><h2>Simple from the start.</h2></Reveal><Steps /></div></section>
      <section><div className="wrap"><Reveal className="sec-head"><Eyebrow>What you'll get</Eyebrow><h2>Everything in one place.</h2></Reveal><FeatureCards /></div></section>
      <Pricing />
      <Services />
      <section className="faq-sec"><div className="wrap"><Reveal><Eyebrow>FAQs</Eyebrow><h2>Good questions.</h2></Reveal><Faq /></div></section>
      <CtaBanner /><RiskNote />
    </>
  );
}
