 "use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDown, ArrowUp, Cloud, CloudDrizzle, CloudFog, CloudLightning,
  CloudRain, CloudSnow, CloudSun, Droplets, Heart, LocateFixed, MapPin,
  Moon, RefreshCw, Search, Sun, Sunrise, Sunset, Thermometer, Wind, X
} from "lucide-react";

type Place = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
  timezone?: string;
};
type WeatherData = {
  latitude: number;
  longitude: number;
  timezone: string;
  current: {
    time: string; temperature_2m: number; relative_humidity_2m: number;
    apparent_temperature: number; is_day: number; precipitation: number;
    weather_code: number; wind_speed_10m: number; cloud_cover: number;
  };
  hourly: {
    time: string[]; temperature_2m: number[]; precipitation_probability: number[];
    weather_code: number[];
  };
  daily: {
    time: string[]; weather_code: number[]; temperature_2m_max: number[];
    temperature_2m_min: number[]; sunrise: string[]; sunset: string[];
    precipitation_probability_max: number[];
  };
};

const DEFAULT_PLACE: Place = {
  id: 0, name: "Lucknow", country: "India", admin1: "Uttar Pradesh",
  latitude: 26.8467, longitude: 80.9462, timezone: "Asia/Kolkata"
};

function weatherLabel(code: number): string {
  if (code === 0) return "Clear sky";
  if (code === 1) return "Mainly clear";
  if (code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if ([45, 48].includes(code)) return "Fog";
  if ([51, 53, 55].includes(code)) return "Drizzle";
  if ([56, 57].includes(code)) return "Freezing drizzle";
  if ([61, 63, 65].includes(code)) return "Rain";
  if ([66, 67].includes(code)) return "Freezing rain";
  if ([71, 73, 75, 77].includes(code)) return "Snow";
  if ([80, 81, 82].includes(code)) return "Rain showers";
  if ([85, 86].includes(code)) return "Snow showers";
  if ([95, 96, 99].includes(code)) return "Thunderstorm";
  return "Weather conditions";
}

function WeatherIcon({ code, size = 34, isDay = true }: { code: number; size?: number; isDay?: boolean }) {
  const props = { size, strokeWidth: 1.7 };
  if (code === 0) return isDay ? <Sun {...props} /> : <Moon {...props} />;
  if (code <= 2) return <CloudSun {...props} />;
  if (code === 3) return <Cloud {...props} />;
  if ([45, 48].includes(code)) return <CloudFog {...props} />;
  if ([51, 53, 55, 56, 57].includes(code)) return <CloudDrizzle {...props} />;
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return <CloudRain {...props} />;
  if ([71, 73, 75, 77, 85, 86].includes(code)) return <CloudSnow {...props} />;
  if ([95, 96, 99].includes(code)) return <CloudLightning {...props} />;
  return <CloudSun {...props} />;
}

function formatHour(time: string) {
  return new Date(time).toLocaleTimeString([], { hour: "numeric" });
}
function formatDay(time: string, index: number) {
  if (index === 0) return "Today";
  if (index === 1) return "Tomorrow";
  return new Date(`${time}T12:00:00`).toLocaleDateString([], { weekday: "short" });
}
function toF(c: number) { return (c * 9) / 5 + 32; }
function temp(value: number, unit: "C" | "F") {
  return `${Math.round(unit === "C" ? value : toF(value))}°`;
}
function locationLabel(place: Place) {
  return [place.admin1, place.country].filter(Boolean).join(", ");
}

export default function Home() {
  const [place, setPlace] = useState<Place>(DEFAULT_PLACE);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [unit, setUnit] = useState<"C" | "F">("C");
  const [favorites, setFavorites] = useState<Place[]>([]);
  const [showSearch, setShowSearch] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("weathersphere-favorites");
      if (saved) setFavorites(JSON.parse(saved) as Place[]);
    } catch { /* Ignore invalid browser storage. */ }
  }, []);

  const loadWeather = useCallback(async (selected: Place) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        latitude: String(selected.latitude),
        longitude: String(selected.longitude),
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,cloud_cover",
        hourly: "temperature_2m,precipitation_probability,weather_code",
        daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max",
        timezone: "auto",
        forecast_days: "7"
      });
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
      if (!response.ok) throw new Error("The weather provider is temporarily unavailable. Please try again.");
      const data = await response.json() as WeatherData;
      if (!data.current || !data.hourly || !data.daily) throw new Error("Weather data was incomplete. Please refresh.");
      setWeather(data);
      setUpdatedAt(new Date());
      setPlace({ ...selected, timezone: data.timezone });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load weather. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadWeather(DEFAULT_PLACE); }, [loadWeather]);

  const searchPlaces = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const term = query.trim();
    if (term.length < 2) {
      setError("Enter at least two letters to search for a city.");
      return;
    }
    setSearching(true);
    setError("");
    setResults([]);
    try {
      const params = new URLSearchParams({ name: term, count: "8", language: "en", format: "json" });
      const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`);
      if (!response.ok) throw new Error("City search is temporarily unavailable. Please try again.");
      const data = await response.json() as { results?: Place[] };
      setResults(data.results ?? []);
      if (!data.results?.length) setError("No matching cities found. Try adding the country name.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "City search failed.");
    } finally {
      setSearching(false);
    }
  };

  const selectPlace = (selected: Place) => {
    setPlace(selected);
    setResults([]);
    setQuery("");
    setShowSearch(false);
    void loadWeather(selected);
  };

  const useMyLocation = () => {
    setError("");
    if (!navigator.geolocation) {
      setError("Location is not supported by this browser. Search for a city instead.");
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      const selected: Place = {
        id: Date.now(), name: "Your location", latitude: coords.latitude,
        longitude: coords.longitude, country: "Local area"
      };
      try {
        const reverse = await fetch(`https://geocoding-api.open-meteo.com/v1/reverse?latitude=${coords.latitude}&longitude=${coords.longitude}&language=en&format=json`);
        if (reverse.ok) {
          const data = await reverse.json() as { results?: Place[] };
          if (data.results?.[0]) {
            const p = data.results[0];
            selectPlace({ ...p, latitude: coords.latitude, longitude: coords.longitude });
            return;
          }
        }
      } catch { /* Weather can still be fetched from coordinates. */ }
      selectPlace(selected);
    }, (geoError) => {
      setLoading(false);
      setError(geoError.code === 1 ? "Location permission was denied. Search for a city instead." : "Could not determine your location. Try city search.");
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
  };

  const toggleFavorite = () => {
    const exists = favorites.some(f => f.latitude === place.latitude && f.longitude === place.longitude);
    const next = exists
      ? favorites.filter(f => !(f.latitude === place.latitude && f.longitude === place.longitude))
      : [{ ...place }, ...favorites].slice(0, 8);
    setFavorites(next);
    try { localStorage.setItem("weathersphere-favorites", JSON.stringify(next)); } catch { /* Storage may be disabled. */ }
  };

  const isFavorite = favorites.some(f => f.latitude === place.latitude && f.longitude === place.longitude);
  const hourlyIndices = useMemo(() => {
    if (!weather) return [];
    const currentTime = weather.current.time;
    let start = weather.hourly.time.findIndex(t => t >= currentTime);
    if (start < 0) start = 0;
    return Array.from({ length: 12 }, (_, i) => start + i).filter(i => i < weather.hourly.time.length);
  }, [weather]);

  const formatClock = (value?: string) => {
    if (!value) return "--";
    return new Date(value).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", timeZone: weather?.timezone || undefined });
  };

  return (
    <main className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar">
        <a className="brand" href="/" aria-label="WeatherSphere home">
          <span className="brand-mark"><CloudSun size={23} /></span>
          <span>Weather<span className="brand-light">Sphere</span></span>
        </a>
        <div className="top-actions">
          <button className="unit-switch" onClick={() => setUnit(unit === "C" ? "F" : "C")} aria-label="Toggle temperature units">
            <span className={unit === "C" ? "unit-active" : ""}>°C</span><span className="unit-divider">/</span><span className={unit === "F" ? "unit-active" : ""}>°F</span>
          </button>
          <button className="icon-button" onClick={useMyLocation} title="Use my location" aria-label="Use my location"><LocateFixed size={18} /></button>
          <button className="icon-button" onClick={() => setShowSearch(!showSearch)} title="Search city" aria-label="Search city"><Search size={18} /></button>
        </div>
      </header>

      <section className="intro-row">
        <div>
          <p className="eyebrow"><span className="live-dot" /> LIVE WEATHER & FORECAST</p>
          <h1>Weather, <span>where you are.</span></h1>
          <p className="intro-copy">A clearer view of your world, one forecast at a time.</p>
        </div>
        <button className="refresh-button" onClick={() => void loadWeather(place)} disabled={loading}>
          <RefreshCw size={16} className={loading ? "spin" : ""} /> Refresh
        </button>
      </section>

      {showSearch && (
        <section className="search-panel">
          <form className="search-form" onSubmit={searchPlaces}>
            <Search size={19} />
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search a city or place…" aria-label="Search a city or place" autoFocus />
            <button type="submit" disabled={searching}>{searching ? "Searching…" : "Search"}</button>
            <button className="close-search" type="button" onClick={() => { setShowSearch(false); setResults([]); }} aria-label="Close search"><X size={18} /></button>
          </form>
          {results.length > 0 && <div className="search-results">{results.map((item, index) => (
            <button className="search-result" key={`${item.id}-${item.latitude}-${index}`} onClick={() => selectPlace(item)}>
              <MapPin size={17} /><span><strong>{item.name}</strong><small>{locationLabel(item) || "Location"}</small></span><span className="coordinates">{item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}</span>
            </button>
          ))}</div>}
        </section>
      )}

      {error && <div className="error-banner" role="status"><span>{error}</span><button onClick={() => setError("")} aria-label="Dismiss error"><X size={16} /></button></div>}

      {favorites.length > 0 && (
        <section className="favorites-row">
          <span className="section-kicker"><Heart size={14} /> SAVED PLACES</span>
          <div className="favorite-chips">{favorites.map(f => (
            <button key={`${f.latitude}-${f.longitude}`} className="favorite-chip" onClick={() => selectPlace(f)}>{f.name}<span>{f.country ? `, ${f.country}` : ""}</span></button>
          ))}</div>
        </section>
      )}

      <section className="main-grid">
        <article className="hero-weather panel">
          <div className="hero-topline">
            <div className="place-info">
              <p className="section-kicker"><MapPin size={14} /> CURRENT LOCATION</p>
              <h2>{place.name}</h2>
              <p className="place-subtitle">{locationLabel(place) || "Weather at selected coordinates"}</p>
            </div>
            <button className={`favorite-button ${isFavorite ? "favorited" : ""}`} onClick={toggleFavorite} aria-label={isFavorite ? "Remove favorite" : "Save favorite"} title={isFavorite ? "Remove favorite" : "Save favorite"}><Heart size={18} fill={isFavorite ? "currentColor" : "none"} /></button>
          </div>

          {loading && !weather ? <div className="loading-state"><span className="loader" />Fetching real weather data…</div> : weather ? (
            <>
              <div className="hero-temp-row">
                <div className="temperature">{temp(weather.current.temperature_2m, unit)}<span>{unit}</span></div>
                <div className="hero-condition"><WeatherIcon code={weather.current.weather_code} size={76} isDay={weather.current.is_day === 1} /><span>{weatherLabel(weather.current.weather_code)}</span></div>
              </div>
              <p className="feels-like"><Thermometer size={16} /> Feels like {temp(weather.current.apparent_temperature, unit)}</p>
              <div className="hero-divider" />
              <div className="sun-times">
                <div><span className="sun-icon sunrise"><Sunrise size={20} /></span><span><small>Sunrise</small><strong>{formatClock(weather.daily.sunrise[0])}</strong></span></div>
                <div><span className="sun-icon sunset"><Sunset size={20} /></span><span><small>Sunset</small><strong>{formatClock(weather.daily.sunset[0])}</strong></span></div>
                <div className="last-updated"><small>Last fetched</small><strong>{updatedAt?.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) ?? "—"}</strong></div>
              </div>
            </>
          ) : <div className="loading-state">Weather data is not available. Try refreshing.</div>}
        </article>

        <article className="stats-panel panel">
          <div className="panel-heading"><div><p className="section-kicker">AT A GLANCE</p><h3>Current conditions</h3></div><Activity size={20} className="muted-icon" /></div>
          <div className="stats-grid">
            <div className="stat-card"><span className="stat-icon humidity"><Droplets size={19} /></span><span className="stat-label">Humidity</span><strong>{weather ? `${weather.current.relative_humidity_2m}%` : "—"}</strong><small>Relative humidity</small></div>
            <div className="stat-card"><span className="stat-icon wind"><Wind size={19} /></span><span className="stat-label">Wind speed</span><strong>{weather ? `${Math.round(weather.current.wind_speed_10m)} <small>km/h</small>` : "—"}</strong><small>10 m above ground</small></div>
            <div className="stat-card"><span className="stat-icon rain"><CloudRain size={19} /></span><span className="stat-label">Precipitation</span><strong>{weather ? `${weather.current.precipitation} <small>mm</small>` : "—"}</strong><small>Current amount</small></div>
            <div className="stat-card"><span className="stat-icon cloud"><Cloud size={19} /></span><span className="stat-label">Cloud cover</span><strong>{weather ? `${weather.current.cloud_cover}%` : "—"}</strong><small>Sky coverage</small></div>
          </div>
        </article>
      </section>

      <section className="panel forecast-panel">
        <div className="panel-heading forecast-heading"><div><p className="section-kicker">PLAN YOUR DAY</p><h3>Next hours</h3></div><span className="forecast-caption">12-hour outlook</span></div>
        <div className="hourly-scroll">
          {weather && hourlyIndices.map(i => (
            <div className={`hour-card ${weather.hourly.time[i] === weather.current.time ? "hour-now" : ""}`} key={weather.hourly.time[i]}>
              <span className="hour-label">{weather.hourly.time[i] === weather.current.time ? "Now" : formatHour(weather.hourly.time[i])}</span>
              <WeatherIcon code={weather.hourly.weather_code[i]} size={26} />
              <strong>{temp(weather.hourly.temperature_2m[i], unit)}</strong>
              <span className="rain-prob"><Droplets size={12} /> {weather.hourly.precipitation_probability[i] ?? 0}%</span>
            </div>
          ))}
          {!weather && <p className="empty-forecast">Hourly forecast will appear when weather loads.</p>}
        </div>
      </section>

      <section className="panel forecast-panel">
        <div className="panel-heading forecast-heading"><div><p className="section-kicker">THE WEEK AHEAD</p><h3>7-day forecast</h3></div><span className="forecast-caption">Daily highs & lows</span></div>
        <div className="daily-list">
          {weather && weather.daily.time.map((day, i) => (
            <div className="daily-row" key={day}>
              <span className="daily-name">{formatDay(day, i)}</span>
              <span className="daily-condition"><WeatherIcon code={weather.daily.weather_code[i]} size={22} /><span>{weatherLabel(weather.daily.weather_code[i])}</span></span>
              <span className="daily-rain"><Droplets size={13} /> {weather.daily.precipitation_probability_max[i] ?? 0}%</span>
              <span className="daily-range"><span>{temp(weather.daily.temperature_2m_min[i], unit)}</span><span className="range-track"><span style={{ left: `${Math.max(0, Math.min(100, (weather.daily.temperature_2m_min[i] + 10) * 1.1))}%`, width: `${Math.max(8, Math.min(80, (weather.daily.temperature_2m_max[i] - weather.daily.temperature_2m_min[i]) * 2.2))}%` }} /></span><strong>{temp(weather.daily.temperature_2m_max[i], unit)}</strong></span>
            </div>
          ))}
          {!weather && <p className="empty-forecast">Daily forecast will appear when weather loads.</p>}
        </div>
      </section>

      <footer className="footer">
        <div className="footer-brand"><CloudSun size={19} /><span>WeatherSphere</span></div>
        <p>Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>. Forecasts are model-based estimates and may differ from local observations.</p>
        <span className="footer-time">{weather?.timezone ?? "Local time"} · {updatedAt ? "Updated " + updatedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Connecting…"}</span>
      </footer>
    </main>
  );
}
