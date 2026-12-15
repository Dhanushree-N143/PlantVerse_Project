import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { HeartIcon } from "./Icons.jsx";
import PlantImage from "./PlantImage.jsx";

export default function PlantCard({ plant, onFavoriteChange }) {
  const { user, toggleFavorite } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const isFav = Boolean(user?.favorites?.includes(plant.slug));

  async function handleFav(e) {
    e.preventDefault();
    if (!user) {
      toast("Log in to save favourites.");
      setTimeout(() => navigate("/"), 900);
      return;
    }
    try {
      const active = await toggleFavorite(plant.slug);
      toast(active ? `${plant.name} added to favourites` : `${plant.name} removed from favourites`);
      onFavoriteChange?.();
    } catch (err) {
      toast(err.message);
    }
  }

  return (
    <article className="card plant-card fade-up">
      <button className={`fav-btn ${isFav ? "active" : ""}`} onClick={handleFav} aria-label={`Toggle favorite for ${plant.name}`}>
        <HeartIcon />
      </button>
      <div className="thumb"><PlantImage plant={plant} /></div>
      <div className="body">
        <span className="chip" style={{ marginBottom: ".5rem" }}>{plant.tag}</span>
        <h3>{plant.name.toUpperCase()}</h3>
        <p>{plant.blurb}</p>
        <Link className="view-link" to={`/care-guide/${plant.slug}`}>View Care Guide &rarr;</Link>
      </div>
    </article>
  );
}
