import Seo from "../../components/Seo";
import Button from "../../components/Button";
import Photo from "../../components/Photo";
import Reveal from "../../components/Reveal";
import { useSite } from "../../context/SiteContext";
import { Eyebrow, SocialLinks, CtaBanner, Accomplishments, RiskNote } from "../../components/sections";

export default function About() {
  const { settings: s } = useSite();
  return (
    <>
      <Seo title={`About ${s.founder_name}`} path="/about" description={`Meet ${s.founder_name}, founder of ${s.brand_name}: structured forex training, practical guidance and a supportive learning environment.`} image={s.about_image} />
      <section className="about-hero"><div className="wrap about-grid">
        <Reveal className="about-copy">
          <Eyebrow>About</Eyebrow><h1>Meet {s.founder_name}</h1>
          <p className="lead">I’m {s.founder_name}, the founder of {s.brand_name}. My goal is to make forex trading easier to understand and accessible to individuals who want to learn how the financial markets work.</p>
          <p>Through the academy, I aim to provide structured training, practical guidance and a supportive learning environment.</p>
          {s.founder_quote && <blockquote>{s.founder_quote}</blockquote>}
          <SocialLinks settings={s} />
          <div className="ctas"><Button to="/enrol">Enrol Now</Button><Button to="/course" variant="ghost">Explore the Programme</Button></div>
        </Reveal>
        <Photo className="about-photo" src={s.about_image} eager label={`${s.founder_name} — portrait`} alt={`${s.founder_name}, founder of ${s.brand_name}`} />
      </div></section>
      <Accomplishments />
      <section className="values"><div className="wrap">
        <Reveal><Eyebrow>How the academy works</Eyebrow><h2>Clear teaching. Honest expectations.</h2></Reveal>
        <div className="feat-grid three">
          {[["Structured", "Six weeks, one focus each week, from the basics to risk management."], ["Practical", "Demonstrations on real charts and help setting up your accounts and MT5."], ["Honest", "Education only. Trading carries risk and no profits are guaranteed."]].map(([t, d], i) => (
            <Reveal key={t} delay={i * 80} className="feat"><span className="fi">0{i + 1}</span><h3>{t}</h3><p>{d}</p></Reveal>))}
        </div>
      </div></section>
      <CtaBanner /><RiskNote />
    </>
  );
}
