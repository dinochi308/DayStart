import { useCallback, useEffect, useRef, useState } from 'react';
import type { AggregatedWeather, CityLocation, UserSettings } from '../types';
import type { CwaBundle } from '../services/cwaService';
import { fetchAggregatedWeather, ForecastUnavailable } from '../services/weatherAggregator';

const CACHE_KEY = 'daystart_last_forecast_v1';
const REFRESH_MS = 30 * 60_000;
const MAX_AGE_MS = 3 * 60 * 60_000;

export function readForecast(location: CityLocation, day: string, now = Date.now()): AggregatedWeather | null {
  try {
    const saved: AggregatedWeather = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null');
    if (!saved || saved.isFallback || saved.location.lat !== location.lat || saved.location.lon !== location.lon ||
        saved.today.date !== day || !saved.tomorrow || !Number.isFinite(saved.current.temp) ||
        !Array.isArray(saved.hourlyToday) || !Array.isArray(saved.sources)) return null;
    const age = now - Date.parse(saved.fetchedAt);
    if (!Number.isFinite(age) || age < 0 || age >= MAX_AGE_MS) return null;
    return { ...saved, location, alerts: [], isFallback: true };
  } catch {
    return null;
  }
}

export function storeForecast(data: AggregatedWeather) {
  if (data.isFallback) return;
  try {
    // Keep storage bounded. Never replay old alerts as active warnings.
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ...data, alerts: [] }));
  } catch {
    // A full or blocked storage area must not discard a successful network response.
  }
}

interface Result {
  location: CityLocation;
  day: string;
  data: AggregatedWeather | null;
  partial: CwaBundle | null;
}

export function useWeather({ location, sources }: UserSettings, day: string, now: Date) {
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(true);
  const request = useRef(0);
  const lastAttempt = useRef(0);

  const refresh = useCallback(async () => {
    const id = ++request.current;
    lastAttempt.current = Date.now();
    setLoading(true);
    try {
      const data = await fetchAggregatedWeather(location, sources);
      if (id !== request.current || data.today.date !== day) return;
      storeForecast(data);
      setResult({ location, day, data, partial: null });
    } catch (error) {
      if (id !== request.current) return;
      const partial = error instanceof ForecastUnavailable ? error.cwa : null;
      setResult({ location, day, data: readForecast(location, day), partial });
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, [location, sources, day]);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(refresh, REFRESH_MS);
    const resume = () => {
      if (!document.hidden && Date.now() - lastAttempt.current >= REFRESH_MS) void refresh();
    };
    window.addEventListener('online', refresh);
    document.addEventListener('visibilitychange', resume);
    return () => {
      ++request.current;
      window.clearInterval(timer);
      window.removeEventListener('online', refresh);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [refresh]);

  const match = result?.location === location && result.day === day;
  const data = match ? result.data : null;
  const age = data ? now.getTime() - Date.parse(data.fetchedAt) : Infinity;
  return {
    weather: age < MAX_AGE_MS ? data : null,
    partial: match && result.partial && now.getTime() - Date.parse(result.partial.updatedAt) < MAX_AGE_MS
      ? result.partial : null,
    loading: loading || !match,
    refresh,
  };
}
