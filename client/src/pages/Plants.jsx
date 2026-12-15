import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import PlantCard from "../components/PlantCard.jsx";

const CHIPS = [
  ["all", "All"],
  ["favorites", "♥ Favourites"],
  ["Popular", "Popular"],
  ["Low Maintenance", "Low Maintenance"],
  ["Succulent", "Succulent"],
  ["Air Purifying", "Air Purifying"],
  ["Beginner Friendly", "Beginner"],
];

export default function Plants() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const activeTag = params.get("view") === "favorites" ? "favorites" : params.get("tag") || "all";
  const [term, setTerm] = useState("");
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => { document.title = "PlantVerse — Plants"; }, []);

  // Fetch from the API whenever the search term or tag changes (debounced)
  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      setError("");
      const tag = activeTag === "favorites" ? "all" : activeTag;
      api.plants({ q: term, tag })
        .then(setPlants)
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    }, 200);
    return () => clearTimeout(t);
  }, [term, activeTag]);

  const visible = useMemo(() => {
    if (activeTag !== "favorites") return plants;
    const favs = user?.favorites || [];
    return plants.filter((p) => favs.includes(p.slug));
  }, [plants, activeTag, user]);

  function selectChip(tag) {
    if (tag === "favorites") setParams({ view: "favorites" });
    else if (tag === "all") setParams({});
    else setParams({ tag });
  }

  const isFavView = activeTag === "favorites";
  return (
    <>
      <Link className="btn-ghost" to="/home">&larr; Back to Home</Link>
      <h1 style={{ marginTop: ".6rem" }}>{isFavView ? "MY FAVOURITE PLANTS" : "PLANTS"}</h1>

      <div className="plants-toolbar">
        <div className="search-wrap">
          <svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
          <input type="search" placeholder="Search for plants…" aria-label="Search for plants"
                 value={term} onChange={(e) => setTerm(e.target.value)} />
        </div>
        <div className="filter-chips">
          {CHIPS.map(([tag, label]) => (
            <button key={tag} className={`filter-chip ${tag === "favorites" ? "fav-chip" : ""} ${activeTag === tag ? "active" : ""}`}
                    onClick={() => selectChip(tag)}>{label}</button>
          ))}
        </div>
      </div>

      {error && <p className="geo-error">{error}</p>}
      <div className="grid-plants">
        {visible.map((p) => <PlantCard key={p.slug} plant={p} />)}
      </div>
      <div className={`empty-state ${!loading && !error && visible.length === 0 ? "show" : ""}`}>
        <h3>{isFavView ? "No favourites yet" : "No plants found"}</h3>
        <p>{isFavView
          ? (user ? "Tap the heart on any plant to save it here." : "Log in to save favourite plants.")
          : "Try a different search term or filter."}</p>
      </div>
    </>
  );
}
