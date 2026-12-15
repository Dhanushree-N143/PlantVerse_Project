import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import { useToast } from "../context/ToastContext.jsx";
import { saveWeather } from "../lib/weatherStore.js";
import PlantImage from "./PlantImage.jsx";

const LAST_GEO_KEY = "plantverse_last_geo";
const cap = (s) => s[0].toUpperCase() + s.slice(1);

/* Geolocation API: getCurrentPosition, watchPosition, clearWatch.
   Climate zone, season and recommended plants now come from /api/climate. */
export default function GeoPanel() {
  const toast = useToast();
  const [status, setStatus] = useState(null); // {type:"info"|"error", text}
  const [result, setResult] = useState(null);
  const [live, setLive] = useState(false);
  const watchId = useRef(null);

  const handlePosition = useCallback(async (coords, opts = {}) => {
    const { latitude, longitude, accuracy } = coords;
    try {
      const [climate, weather] = await Promise.all([
        api.climate(latitude, longitude),
        api.weather(latitude, longitude).catch(() => null), // weather is a bonus — never block on it
      ]);
      if (weather && !opts.note) saveWeather(weather); // lets My Garden adapt watering schedules
      setResult({ latitude, longitude, accuracy, climate, weather, live: opts.live, at: new Date(), note: opts.note });
      setStatus(null);
      if (!opts.note) {
        try { localStorage.setItem(LAST_GEO_KEY, JSON.stringify({ latitude, longitude, at: Date.now() })); } catch { /* storage blocked */ }
      }
    } catch (err) {
      setStatus({ type: "error", text: err.message });
    }
  }, []);

  const handleError = (err) =>
    setStatus({ type: "error", text: `Couldn't get your location (${err.message}). You can still browse the general care tips above.` });

  // Replay last known location so the panel isn't empty
  useEffect(() => {
    let last = null;
    try { last = JSON.parse(localStorage.getItem(LAST_GEO_KEY)); } catch { /* ignore */ }
    if (last) {
      const ago = Math.round((Date.now() - last.at) / 60000);
      const note = ago < 1 ? "(just now)" : `(last checked ${ago} minute${ago === 1 ? "" : "s"} ago — click “Use my location” to refresh)`;
      handlePosition({ latitude: last.latitude, longitude: last.longitude, accuracy: null }, { note });
    }
    return () => { if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current); };
  }, [handlePosition]);

  function locateOnce() {
    if (!("geolocation" in navigator)) return setStatus({ type: "error", text: "Geolocation isn't supported in this browser." });
    setStatus({ type: "info", text: "Locating you…" });
    navigator.geolocation.getCurrentPosition((pos) => handlePosition(pos.coords), handleError,
      { enableHighAccuracy: false, timeout: 10000 });
  }

  function toggleLive() {
    if (!("geolocation" in navigator)) return setStatus({ type: "error", text: "Geolocation isn't supported in this browser." });
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
      setLive(false);
      toast("Stopped live tracking.");
      return;
    }
    setLive(true);
    setStatus({ type: "info", text: "Starting live tracking…" });
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => handlePosition(pos.coords, { live: true }),
      (err) => { handleError(err); setLive(false); watchId.current = null; },
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
  }

  const c = result?.climate;
  return (
    <div className="geo-panel">
      <div className="geo-panel-inner">
        <div>
          <h2 style={{ color: "#fff" }}>Climate-aware tips <span style={{ fontWeight: 400, fontSize: ".9rem" }}>(Geolocation API)</span></h2>
          <p>Share your location and PlantVerse will estimate your climate zone, current season, and suggest plants suited to it — right now, based on where you are.</p>
          <div className="geo-actions">
            <button className="btn-secondary" style={{ background: "#fff" }} onClick={locateOnce}>Use my location</button>
            <button className={`btn-secondary geo-live-btn ${live ? "active" : ""}`} onClick={toggleLive}
                    style={{ background: "transparent", color: "#fff", borderColor: "rgba(255,255,255,.6)" }}>
              {live ? <><span className="geo-live-dot"></span>Stop tracking</> : "Track live location"}
            </button>
          </div>
          <div className="geo-result">
            {status && <p className={`geo-line ${status.type === "error" ? "geo-error" : ""}`}>{status.text}</p>}
            {!status && c && (
              <>
                <p className="geo-line"><b>Location:</b> {result.latitude.toFixed(3)}°, {result.longitude.toFixed(3)}°{" "}
                  {result.accuracy ? `(±${Math.round(result.accuracy)}m accuracy)` : ""}</p>
                <p className="geo-line"><b>Estimated climate zone:</b> {cap(c.zone)} — {c.hemisphere} Hemisphere</p>
                <p className="geo-line"><b>Right now:</b> it's roughly {c.season} where you are — {c.seasonTip}</p>
                <p className="geo-line">{c.zoneCopy}</p>
                {result.weather && (
                  <div className="weather-box">
                    <p className="geo-line"><b>Weather now:</b> {Math.round(result.weather.temperature)}°C · {result.weather.humidity}% humidity · {result.weather.rainNext3Days}mm rain expected over 3 days</p>
                    {result.weather.advice.map((a, i) => <p className="geo-line" key={i}>💧 {a}</p>)}
                  </div>
                )}
                {result.live && <p className="geo-line" style={{ opacity: 0.85 }}>Updated {result.at.toLocaleTimeString()} — tracking live.</p>}
                {result.note && <p className="geo-line" style={{ opacity: 0.8 }}>{result.note}</p>}
              </>
            )}
          </div>
        </div>
      </div>
      <div className="geo-recommend">
        {c && c.plants.length > 0 && (
          <>
            <p className="geo-recommend-title">Recommended for your climate</p>
            <div className="geo-recommend" style={{ marginTop: 0 }}>
              {c.plants.map((p) => (
                <Link key={p.slug} className="geo-plant-card" to={`/care-guide/${p.slug}`}>
                  <span className="geo-plant-thumb"><PlantImage plant={p} alt={p.name} /></span>
                  <span>
                    <span className="geo-plant-name">{p.name}</span>
                    <span className="geo-plant-why" style={{ display: "block" }}>Suited to a {c.zone} climate</span>
                  </span>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
