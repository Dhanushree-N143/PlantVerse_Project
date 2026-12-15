import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import PlantCard from "../components/PlantCard.jsx";

const AI_CARDS = [
  { emoji: "🌿", title: "PlantBot", text: "Chat with an AI plant expert that knows your garden.", action: "chat" },
  { emoji: "🩺", title: "Plant Doctor", text: "Snap a photo to identify a plant and diagnose problems.", to: "/doctor" },
  { emoji: "💚", title: "Plant Matchmaker", text: "Four questions to find the perfect plant for your home.", to: "/matchmaker" },
  { emoji: "🪴", title: "My Garden", text: "Weather-smart watering reminders and an AI weekly plan.", to: "/garden" },
];

const FEATURES = [
  ["/plants", "Discover Plants", <path key="a" d="M12 22V12M12 12C12 7 9 4 5 4c0 5 3 8 7 8Zm0 0c0-5 3-8 7-8 0 5-3 8-7 8Z" />],
  ["/care-guide", "Care Guides", <path key="b" d="M12 2v6M12 22c4-2 7-6 7-11a7 7 0 0 0-14 0c0 5 3 9 7 11Z" />],
  ["/community", "Communities", <><rect x="4" y="7" width="16" height="12" rx="2" /><path d="M9 7V5a3 3 0 0 1 6 0v2" /></>],
  ["/plants", "Plant Shop", <><circle cx="9" cy="20" r="1.4" /><circle cx="17" cy="20" r="1.4" /><path d="M3 4h2l2.4 11.6A2 2 0 0 0 9.4 17h7.2a2 2 0 0 0 2-1.6L20 7H6" /></>],
];

export default function Home() {
  const [plants, setPlants] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "PlantVerse — Home";
    api.plants({ limit: 4 }).then(setPlants).catch((e) => setError(e.message));
  }, []);

  return (
    <>
      <section className="hero-verse">
        <div className="hero-copy fade-up">
          <span className="eyebrow">Home</span>
          <h1>Welcome to <span className="gradient-text">PlantVerse!</span></h1>
          <p>Your green companion, for a better tomorrow. Discover new plants, learn how to care for them, and connect with growers who get it.</p>
          <div className="hero-actions">
            <Link className="btn-primary" to="/plants">Explore Plants</Link>
            <Link className="btn-secondary" to="/community">Join Community</Link>
          </div>
        </div>
        <div className="hero-scene" aria-hidden="true">
          <svg viewBox="0 0 220 260" className="floating" style={{ animationDelay: ".2s" }}>
            <path d="M110 250 L110 130" stroke="#2d5016" strokeWidth="8" strokeLinecap="round" />
            <path d="M110 190 C60 175 35 120 55 65 C100 85 125 135 110 190Z" fill="#3f7d3a" />
            <path d="M110 160 C160 148 185 100 168 50 C122 65 100 110 110 160Z" fill="#7fb56e" />
          </svg>
          <svg viewBox="0 0 160 200" className="floating" style={{ animationDelay: "1.4s", height: "70%" }}>
            <path d="M80 195 L80 100" stroke="#2d5016" strokeWidth="6" strokeLinecap="round" />
            <path d="M80 150 C45 140 30 100 45 60 C80 75 95 115 80 150Z" fill="#7fb56e" />
          </svg>
        </div>
      </section>

      <div className="grid-features">
        {FEATURES.map(([to, label, icon]) => (
          <Link key={label} className="feature" to={to}>
            <span className="feature-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3f7d3a" strokeWidth="2">{icon}</svg>
            </span>
            <span>{label}</span>
          </Link>
        ))}
      </div>

      <div className="section-title">
        <h2>✨ Powered by AI</h2>
      </div>
      <div className="ai-grid">
        {AI_CARDS.map((c) => {
          const body = (<><span className="ai-emoji">{c.emoji}</span><h3>{c.title}</h3><p>{c.text}</p></>);
          return c.to
            ? <Link key={c.title} className="card ai-card" to={c.to}>{body}</Link>
            : <button key={c.title} className="card ai-card" onClick={() => window.dispatchEvent(new CustomEvent("plantbot:ask"))}>{body}</button>;
        })}
      </div>

      <div className="section-title">
        <h2>Featured Plants</h2>
        <Link className="see-all" to="/plants">See all &rarr;</Link>
      </div>
      {error && <p className="geo-error">{error}</p>}
      <div className="grid-plants">
        {plants.map((p) => <PlantCard key={p.slug} plant={p} />)}
      </div>
    </>
  );
}
