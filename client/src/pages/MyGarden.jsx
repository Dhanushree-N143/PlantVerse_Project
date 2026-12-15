import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import PlantImage from "../components/PlantImage.jsx";
import { loadWeather } from "../lib/weatherStore.js";
import { playChime } from "../lib/chime.js";

const STATUS = { overdue: "Overdue", today: "Water today", soon: "Due tomorrow", ok: "All good" };

function dueText(g) {
  if (g.dueIn < 0) return `Overdue by ${-g.dueIn} day${g.dueIn === -1 ? "" : "s"}`;
  if (g.dueIn === 0) return "Needs water today";
  return `Next watering in ${g.dueIn} day${g.dueIn === 1 ? "" : "s"}`;
}

export default function MyGarden() {
  const { user, loading } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [catalogue, setCatalogue] = useState([]);
  const [slug, setSlug] = useState("");
  const [nickname, setNickname] = useState("");
  const [plan, setPlan] = useState(null);
  const [planBusy, setPlanBusy] = useState(false);
  const [notifPerm, setNotifPerm] = useState(typeof Notification !== "undefined" ? Notification.permission : "denied");

  const weather = useMemo(loadWeather, []);
  const factor = weather?.wateringFactor && weather.wateringFactor !== 1 ? weather.wateringFactor : undefined;

  useEffect(() => { document.title = "PlantVerse — My Garden"; }, []);
  useEffect(() => { api.plants().then((p) => { setCatalogue(p); setSlug(p[0]?.slug || ""); }).catch(() => {}); }, []);

  const load = useCallback(() => {
    api.garden(factor).then(setItems).catch((e) => toast(e.message));
  }, [factor, toast]);
  useEffect(() => { if (user) load(); }, [user, load]);

  const dueNow = (items || []).filter((g) => g.dueIn <= 0);

  // Browser notification (once per session) when plants need water
  useEffect(() => {
    if (notifPerm !== "granted" || !dueNow.length || sessionStorage.getItem("plantverse_notified")) return;
    sessionStorage.setItem("plantverse_notified", "1");
    new Notification("PlantVerse 💧", { body: `${dueNow.map((g) => g.nickname).join(", ")} ${dueNow.length === 1 ? "needs" : "need"} water today.`, icon: "/favicon.png" });
  }, [notifPerm, dueNow.length]); // eslint-disable-line react-hooks/exhaustive-deps

  async function enableReminders() {
    if (typeof Notification === "undefined") return toast("This browser doesn't support notifications.");
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
    toast(perm === "granted" ? "Reminders on — we'll nudge you when plants are thirsty." : "Notifications were blocked.");
  }

  async function add(e) {
    e.preventDefault();
    try {
      const item = await api.addToGarden(slug, nickname.trim(), factor);
      setItems((is) => [...is, item]);
      setNickname("");
      toast(`${item.nickname} joined your garden!`);
    } catch (err) { toast(err.message); }
  }

  async function water(g) {
    try {
      const updated = await api.waterPlant(g.id, factor);
      setItems((is) => is.map((i) => (i.id === g.id ? updated : i)));
      playChime();
      toast(`${g.nickname} watered 💧`);
    } catch (err) { toast(err.message); }
  }

  async function remove(g) {
    try {
      await api.removeFromGarden(g.id);
      setItems((is) => is.filter((i) => i.id !== g.id));
      toast(`${g.nickname} removed.`);
    } catch (err) { toast(err.message); }
  }

  async function makePlan() {
    setPlanBusy(true);
    try { setPlan(await api.carePlan(weather || undefined)); }
    catch (err) { toast(err.message); }
    finally { setPlanBusy(false); }
  }

  if (!loading && !user) {
    return (
      <div className="ai-gate card">
        <h1>MY GARDEN 🪴</h1>
        <p>Track the plants you own, get watering reminders that adapt to your local weather, and let AI plan your week.</p>
        <Link className="btn-primary" to="/">Log in to start your garden</Link>
      </div>
    );
  }

  const totalWaterings = (items || []).reduce((n, g) => n + g.wateringCount, 0);
  return (
    <>
      <h1>MY GARDEN 🪴</h1>

      <div className="garden-stats">
        <div className="card"><b>{items?.length ?? "–"}</b><span>Plants</span></div>
        <div className="card"><b>{dueNow.length}</b><span>Need water now</span></div>
        <div className="card"><b>{totalWaterings}</b><span>Times watered</span></div>
      </div>

      {factor && (
        <div className="weather-banner">☁️ Schedules are adjusted for your local weather ({Math.round(weather.temperature)}°C, {weather.humidity}% humidity). Re-check your location in a Care Guide to refresh.</div>
      )}
      {!weather && (
        <div className="weather-banner subtle">Tip: open any <Link to="/care-guide">Care Guide</Link> and share your location — your watering schedule will adapt to the weather.</div>
      )}

      <form className="card garden-add" onSubmit={add}>
        <div className="field">
          <label htmlFor="gardenPlant">Add a plant</label>
          <select id="gardenPlant" value={slug} onChange={(e) => setSlug(e.target.value)}>
            {catalogue.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="gardenNick">Nickname (optional)</label>
          <input id="gardenNick" value={nickname} maxLength={40} onChange={(e) => setNickname(e.target.value)} placeholder="e.g. Monty" />
        </div>
        <button className="btn-primary" disabled={!slug}>Add to garden</button>
      </form>

      <div className="garden-actions">
        <button className="btn-secondary" onClick={makePlan} disabled={planBusy || !items?.length}>{planBusy ? "Planning your week…" : "✨ AI care plan for this week"}</button>
        {notifPerm !== "granted" && <button className="btn-ghost" onClick={enableReminders}>🔔 Enable reminders</button>}
      </div>

      {plan && (
        <div className="card plan-card fade-up">
          <h2>Your week ahead</h2>
          <p>{plan.summary}</p>
          <div className="plan-days">
            {plan.days.map((d, i) => (
              <div className="plan-day" key={i}>
                <h4>{d.label}</h4>
                {d.tasks.length ? <ul>{d.tasks.map((t, k) => <li key={k}>{t}</li>)}</ul> : <p className="muted">Rest day 🌤️</p>}
              </div>
            ))}
          </div>
          {plan.tips.length > 0 && <ul className="plain-list tips">{plan.tips.map((t, i) => <li key={i}>💡 {t}</li>)}</ul>}
        </div>
      )}

      {items && items.length === 0 && (
        <div className="empty-state show"><h3>Your garden is empty</h3><p>Add your first plant above, or try the <Link to="/matchmaker">Plant Matchmaker</Link>.</p></div>
      )}

      <div className="garden-grid">
        {(items || []).map((g) => {
          const pct = Math.min(100, Math.round((g.daysSinceWatered / g.intervalDays) * 100));
          return (
            <article className="card plant-card garden-card fade-up" key={g.id}>
              <div className="thumb">{g.plant && <PlantImage plant={g.plant} />}</div>
              <div className="body">
                <span className={`status-chip ${g.status}`}>{STATUS[g.status]}</span>
                <h3>{g.nickname}</h3>
                <p className="muted">{g.plant?.name} · every ~{g.intervalDays} days</p>
                <div className="water-bar" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100"><span className={g.status} style={{ width: `${pct}%` }}></span></div>
                <p className="due-text">{dueText(g)}</p>
                <div className="result-actions">
                  <button className="btn-primary" onClick={() => water(g)}>💧 Water</button>
                  <Link className="btn-ghost" to={`/care-guide/${g.plantSlug}`}>Care guide</Link>
                  <button className="btn-ghost danger" onClick={() => remove(g)} aria-label={`Remove ${g.nickname}`}>Remove</button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
