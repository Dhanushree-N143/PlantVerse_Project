import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";

const ICON = {
  leaf: <path d="M12 22V12M12 12C12 7 9 4 5 4c0 5 3 8 7 8Zm0 0c0-5 3-8 7-8 0 5-3 8-7 8Z" />,
  drop: <path d="M12 2v6M12 22c4-2 7-6 7-11a7 7 0 0 0-14 0c0 5 3 9 7 11Z" />,
  bag: <><rect x="4" y="7" width="16" height="12" rx="2" /><path d="M9 7V5a3 3 0 0 1 6 0v2" /></>,
};
const Icon = ({ name }) => (
  <span className="feature-icon">
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3f7d3a" strokeWidth="2">{ICON[name]}</svg>
  </span>
);

export default function About() {
  // "By the numbers" now comes live from the database
  const [counts, setCounts] = useState({ plants: "–", posts: "–" });

  useEffect(() => {
    document.title = "PlantVerse — About";
    Promise.all([api.plants(), api.posts()])
      .then(([plants, posts]) => setCounts({ plants: plants.length, posts: posts.length }))
      .catch(() => {});
  }, []);

  return (
    <>
      <section className="hero-verse">
        <div className="hero-copy fade-up">
          <span className="eyebrow">About</span>
          <h1>Grown by <span className="gradient-text">plant people</span>, for plant people.</h1>
          <p>PlantVerse started as a simple question: why is it so hard to find plant care advice you can actually trust? We built the place we wished existed — part catalogue, part care manual, part community.</p>
          <div className="hero-actions">
            <Link className="btn-primary" to="/plants">Browse the catalogue</Link>
            <Link className="btn-secondary" to="/community">Meet the community</Link>
          </div>
        </div>
        <div className="hero-scene" aria-hidden="true">
          <svg viewBox="0 0 220 260" className="floating">
            <path d="M110 250 L110 130" stroke="#2d5016" strokeWidth="8" strokeLinecap="round" />
            <path d="M110 190 C60 175 35 120 55 65 C100 85 125 135 110 190Z" fill="#3f7d3a" />
            <path d="M110 160 C160 148 185 100 168 50 C122 65 100 110 110 160Z" fill="#7fb56e" />
          </svg>
        </div>
      </section>

      <div className="section-title"><h2>What PlantVerse gives you</h2></div>
      <div className="grid-features" style={{ gridTemplateColumns: "repeat(3,1fr)" }}>
        <article className="feature"><Icon name="leaf" /><span>A growing catalogue of houseplants with honest, practical descriptions.</span></article>
        <article className="feature"><Icon name="drop" /><span>Care guides that cover light, water, humidity, temperature and pet-safety at a glance.</span></article>
        <article className="feature"><Icon name="bag" /><span>A community feed where growers swap wins, questions, and the occasional dead-leaf confession.</span></article>
      </div>

      <div className="section-title"><h2>Our story</h2></div>
      <section className="card" style={{ padding: "2rem 2.2rem", marginBottom: "2.2rem" }}>
        <p style={{ lineHeight: 1.75, color: "#4a5943", maxWidth: "70ch" }}>
          PlantVerse began as a single overwatered Monstera and a lot of conflicting advice from the internet. The
          idea was small at first: one page, a handful of plants, and the care notes we kept forgetting. It grew the
          way most houseplants do — a little messily, mostly toward the light.
        </p>
        <p style={{ lineHeight: 1.75, color: "#4a5943", maxWidth: "70ch" }}>
          Today PlantVerse is a place to identify what you're growing, understand what it actually needs, and hear
          from other people keeping the same species alive. No jargon, no guesswork — just clear guidance and a
          community that's happy to help when a leaf turns yellow for no obvious reason.
        </p>
      </section>

      <div className="section-title"><h2>By the numbers</h2></div>
      <div className="grid-features">
        <div className="feature"><span className="feature-icon"><strong style={{ color: "#3f7d3a" }}>{counts.plants}</strong></span><span>Plants in the catalogue</span></div>
        <div className="feature"><span className="feature-icon"><strong style={{ color: "#3f7d3a" }}>5</strong></span><span>Care factors tracked per plant</span></div>
        <div className="feature"><span className="feature-icon"><strong style={{ color: "#3f7d3a" }}>{counts.posts}</strong></span><span>Community posts and counting</span></div>
        <div className="feature"><span className="feature-icon">🌍</span><span>Climate-aware tips, wherever you're growing</span></div>
      </div>

      <div className="geo-panel">
        <div>
          <h2 style={{ color: "#fff" }}>Get in touch</h2>
          <p>Found a plant we should add, or a care tip that needs fixing? We'd love to hear it in the community.</p>
        </div>
        <Link className="btn-secondary" to="/community" style={{ background: "#fff" }}>Post in Community</Link>
      </div>
    </>
  );
}
