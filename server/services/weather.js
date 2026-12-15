// Current weather from Open-Meteo (free, no API key) + simple watering advice.
export async function getWeather(lat, lng) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: lat,
    longitude: lng,
    current: "temperature_2m,relative_humidity_2m,precipitation",
    daily: "precipitation_sum,temperature_2m_max",
    forecast_days: 3,
    timezone: "auto",
  });
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error("Weather service unavailable.");
  const data = await res.json();
  const temp = data.current.temperature_2m;
  const humidity = data.current.relative_humidity_2m;
  const rainNext3Days = (data.daily.precipitation_sum || []).reduce((a, b) => a + (b || 0), 0);
  const maxNext3Days = Math.max(...(data.daily.temperature_2m_max || [temp]));

  const advice = [];
  let factor = 1; // multiplies the watering interval: <1 = water more often
  if (maxNext3Days >= 32 || (temp >= 30 && humidity < 50)) {
    factor = 0.85;
    advice.push("It's hot out — soil dries faster, so check your plants a day earlier than usual and keep them off hot window glass.");
  } else if (temp <= 12) {
    factor = 1.25;
    advice.push("It's cold — plants use less water. Stretch your watering gaps and keep them away from drafty windows.");
  }
  if (humidity >= 80 || rainNext3Days >= 8) {
    factor = Math.max(factor, 1.15);
    advice.push("Humid or rainy air slows drying — let the top inch of soil dry out before watering, and water outdoor pots less.");
  }
  if (humidity < 35) {
    advice.push("The air is very dry — humidity-lovers like Peace Lily and Monstera will appreciate a pebble tray or grouping plants together.");
  }
  if (!advice.length) advice.push("Conditions are mild — stick to your normal watering routine.");

  return {
    temperature: temp, humidity, rainNext3Days: Math.round(rainNext3Days * 10) / 10,
    maxNext3Days, wateringFactor: factor, advice,
  };
}
