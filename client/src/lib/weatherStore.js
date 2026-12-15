// The last weather reading (saved by the Care Guide location panel) lets the Garden
// page adjust watering schedules without asking for location again.
const KEY = "plantverse_weather";

export function saveWeather(w) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...w, at: Date.now() })); } catch { /* storage blocked */ }
}

export function loadWeather() {
  try {
    const w = JSON.parse(localStorage.getItem(KEY));
    // readings older than 12 hours are ignored
    return w && Date.now() - w.at < 12 * 3600_000 ? w : null;
  } catch { return null; }
}
