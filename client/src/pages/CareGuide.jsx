import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import PlantImage from "../components/PlantImage.jsx";
import GrowthCanvas from "../components/GrowthCanvas.jsx";
import GeoPanel from "../components/GeoPanel.jsx";

const STAT_ICONS = {
  Light: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  Water: <path d="M12 2s7 8 7 13a7 7 0 0 1-14 0c0-5 7-13 7-13Z" />,
  Humidity: <path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11Z" />,
  Temperature: <path d="M14 14.76V3.5a2 2 0 0 0-4 0v11.26a4 4 0 1 0 4 0Z" />,
  "Pet Friendly": <><circle cx="12" cy="12" r="9" /><path d="M9 9h.01M15 9h.01M8 15c1.5 1.5 6.5 1.5 8 0" /></>,
};

export default function CareGuide() {
  const { slug } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const [plant, setPlant] = useState(null);
  const [more, setMore] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setError("");
    (async () => {
      try {
        // No slug → show the first plant in the catalogue (same as the original page)
        const p = slug ? await api.plant(slug) : (await api.plants({ limit: 1 }))[0];
        if (!p) throw new Error("No plants in the catalogue yet — run `npm run seed`.");
        const others = await api.plants({ exclude: p.slug, limit: 5 });
        if (cancelled) return;
        setPlant(p);
        setMore(others);
        document.title = `${p.name} — Care Guide — PlantVerse`;
      } catch (e) {
        if (!cancelled) setError(e.message);
      }
    })();
    return () => { cancelled = true; };
  }, [slug]);

  if (error) {
    return (
      <>
        <Link className="btn-ghost" to="/plants">&larr; Back to Plants</Link>
        <div className="empty-state show"><h3>Plant not found</h3><p>{error}</p></div>
      </>
    );
  }
  if (!plant) return <p style={{ padding: "2rem 0" }}>Loading care guide…</p>;

  async function addToGarden() {
    if (!user) return toast("Log in to build your garden.");
    try { await api.addToGarden(plant.slug); toast(`${plant.name} added to your garden!`); } catch (e) { toast(e.message); }
  }
  const askBot = () => window.dispatchEvent(new CustomEvent("plantbot:ask", {
    detail: { text: `Give me the top 3 care tips for my ${plant.name}.` },
  }));

  const stats = [
    ["Light", plant.light], ["Water", plant.water], ["Humidity", plant.humidity],
    ["Temperature", plant.temp], ["Pet Friendly", plant.pet],
  ];

  return (
    <>
      <Link className="btn-ghost" to="/plants">&larr; Back to Plants</Link>

      <section className="care-hero">
        <div className="thumb-lg"><PlantImage plant={plant} /></div>
        <div>
          <div className="care-panel"><h2 style={{ color: "#fff", margin: 0 }}>{plant.name.toUpperCase()}</h2></div>
          <div className="care-body">
            <p className="latin">{plant.latin}</p>
            <p className="desc">{plant.desc}</p>
          </div>
        </div>
      </section>

      <div className="care-cta">
        <button className="btn-primary" onClick={askBot}>🌿 Ask PlantBot about this plant</button>
        <button className="btn-secondary" onClick={addToGarden}>+ Add to my garden</button>
      </div>

      <div className="care-stats">
        {stats.map(([label, value]) => (
          <div className="stat" key={label}>
            <span className="stat-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3f7d3a" strokeWidth="2">{STAT_ICONS[label]}</svg>
            </span>
            <b>{label}</b><span>{value}</span>
          </div>
        ))}
      </div>

      {/* HTML5 Video — add your clip at client/public/assets/care-tip.mp4 */}
      <div className="tip-strip">
        <video controls preload="metadata" muted>
          <source src="/assets/care-tip.mp4" type="video/mp4" />
          Your browser does not support embedded video.
        </video>
        <div className="tip-text">
          <span className="tip-eyebrow">Plant Tip</span>
          <p>Wipe the leaves with a damp cloth once in a while to keep them nice and shiny — and watch the short clip alongside for a quick visual reminder.</p>
        </div>
      </div>

      <GrowthCanvas key={plant.slug} color={plant.color} />

      <div className="canvas-panel">
        <h2 style={{ marginBottom: ".5rem" }}>
          Watering Reminder <span style={{ fontWeight: 400, fontSize: ".9rem", color: "#5c6a54" }}>(HTML5 Audio)</span>
        </h2>
        <p style={{ color: "#5c6a54", marginTop: 0 }}>Preview the gentle chime PlantVerse plays when it's time to water this plant.</p>
        <audio controls preload="none">
          <source src="/assets/watering-chime.mp3" type="audio/mpeg" />
          Your browser does not support embedded audio.
        </audio>
      </div>

      <GeoPanel />

      <div className="section-title">
        <h2>More Plants</h2>
        <Link className="see-all" to="/plants">See all &rarr;</Link>
      </div>
      <div className="grid-care">
        {more.map((p) => (
          <Link key={p.slug} to={`/care-guide/${p.slug}`} className="card plant-card">
            <div className="thumb"><PlantImage plant={p} /></div>
            <div className="body"><h3>{p.name}</h3></div>
          </Link>
        ))}
      </div>
    </>
  );
}
