/**
 * Cloudflare Worker Edge Proxy for Taiwan CWA Opendata API
 *
 * Keeps `CWA_API_KEY` strictly server-side with automatic edge caching:
 * - Township Forecast (F-D0047-089, fallback F-C0032-001): 30-min cache
 * - Automatic / Manned Stations (O-A0001-001 & O-A0003-001): 10-min cache
 * - County Weather Alerts (W-C0033-001): 10-min cache
 *
 * Deploy:
 *   cd functions/cwa-proxy
 *   npx wrangler secret put CWA_API_KEY
 *   npx wrangler deploy
 */

const CWA_BASE = 'https://opendata.cwa.gov.tw/api/v1/rest/datastore';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function toNum(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) && n > -90 ? n : null;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function cwaTextToWmoCode(text = '') {
  if (text.includes('雷')) return 95;
  if (text.includes('豪雨') || text.includes('大雨')) return 65;
  if (text.includes('陣雨')) return 80;
  if (text.includes('雨')) return 61;
  if (text.includes('雪')) return 71;
  if (text.includes('霧')) return 45;
  if (text.includes('陰')) return 3;
  if (text.includes('多雲')) return 2;
  if (text.includes('晴')) return 0;
  return 2;
}

async function fetchCwaCached(endpoint, apiKey, ttlSec) {
  const url = `${CWA_BASE}/${endpoint}${endpoint.includes('?') ? '&' : '?'}Authorization=${encodeURIComponent(
    apiKey
  )}&format=JSON`;
  const cache = caches.default;
  const cacheKey = new Request(`https://cwa-cache.internal/${endpoint}`, { method: 'GET' });
  const hit = await cache.match(cacheKey);
  if (hit) return hit.json();

  const res = await fetch(url);
  if (!res.ok) throw new Error(`${endpoint} HTTP ${res.status}`);
  const text = await res.text();
  await cache.put(
    cacheKey,
    new Response(text, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': `public, max-age=${ttlSec}`,
      },
    })
  );
  return JSON.parse(text);
}

function pickNearestStation(json, targetLat, targetLon) {
  const stations = json?.records?.Station;
  if (!Array.isArray(stations)) return null;
  let best = null;
  let bestDist = Infinity;
  for (const s of stations) {
    const c = s?.GeoInfo?.Coordinates?.[0];
    const sLat = toNum(c?.StationLatitude);
    const sLon = toNum(c?.StationLongitude);
    const temp = toNum(s?.WeatherElement?.AirTemperature);
    if (sLat === null || sLon === null || temp === null || temp < -15 || temp > 50) continue;
    const dist = haversineKm(targetLat, targetLon, sLat, sLon);
    if (dist < bestDist) {
      bestDist = dist;
      const hum = toNum(s?.WeatherElement?.RelativeHumidity);
      const windMs = toNum(s?.WeatherElement?.WindSpeed);
      best = {
        name: String(s.StationName ?? '氣象測站'),
        stationId: s.StationId ? String(s.StationId) : undefined,
        county: String(s?.GeoInfo?.CountyName ?? ''),
        distanceKm: Number(dist.toFixed(1)),
        temp: Number(temp.toFixed(1)),
        humidity: hum !== null ? Math.round(hum) : 70,
        windSpeed: windMs !== null ? Number((windMs * 3.6).toFixed(1)) : undefined,
        obsTime: s?.ObsTime?.DateTime,
      };
    }
  }
  return best && best.distanceKm <= 65 ? best : null;
}

function parseAlerts(json, county) {
  const locs = json?.records?.location;
  if (!Array.isArray(locs)) return [];
  const target = locs.find((l) => String(l.locationName ?? '').replace(/台/g, '臺') === county);
  const hazards = target?.hazardConditions?.hazards;
  if (!Array.isArray(hazards)) return [];
  return hazards
    .map((h, i) => {
      const phenomena = String(h?.info?.phenomena ?? '').trim();
      const significance = String(h?.info?.significance ?? '特報').trim();
      if (!phenomena) return null;
      const isSevere =
        phenomena.includes('豪雨') ||
        phenomena.includes('颱風') ||
        phenomena.includes('強風') ||
        phenomena.includes('低溫') ||
        significance.includes('警報');
      return {
        id: `cwa-alert-${county}-${phenomena}-${i}`,
        phenomena,
        significance,
        county,
        startTime: h?.validTime?.startTime,
        endTime: h?.validTime?.endTime,
        description: `${county}發布「${phenomena}${significance}」`,
        severity: isSevere ? 'warning' : 'advisory',
      };
    })
    .filter(Boolean);
}

function parseTownship(json, county, lat, lon) {
  const groups = json?.records?.Locations ?? json?.records?.locations;
  if (!Array.isArray(groups) || !groups.length) return null;
  const g = groups.find((x) => String(x.LocationsName ?? x.locationsName ?? '').replace(/台/g, '臺').includes(county)) || groups[0];
  const list = g?.Location ?? g?.location;
  if (!Array.isArray(list) || !list.length) return null;

  let chosen = list[0];
  let bestD = Infinity;
  for (const item of list) {
    const ilat = toNum(item.Latitude ?? item.lat);
    const ilon = toNum(item.Longitude ?? item.lon);
    if (ilat !== null && ilon !== null) {
      const d = Math.hypot(ilat - lat, ilon - lon);
      if (d < bestD) {
        bestD = d;
        chosen = item;
      }
    }
  }
  const els = chosen.WeatherElement ?? chosen.weatherElement ?? [];
  const readVals = (keys) => {
    const el = els.find((e) => keys.some((k) => String(e.ElementName ?? e.elementName ?? '').includes(k)));
    return (el?.Time ?? el?.time ?? []).slice(0, 8).map((t) => {
      const ev = (t.ElementValue ?? t.elementValue)?.[0] ?? {};
      return (
        ev.Temperature ??
        ev.ApparentTemperature ??
        ev.ProbabilityOfPrecipitation ??
        ev.WindSpeed ??
        ev.Weather ??
        ev.value ??
        Object.values(ev)[0]
      );
    });
  };
  const temps = readVals(['溫度', 'T']).map(toNum).filter((n) => n !== null);
  const apps = readVals(['體感溫度', 'AT']).map(toNum).filter((n) => n !== null);
  const pops = readVals(['降雨機率', 'PoP']).map(toNum).filter((n) => n !== null);
  const winds = readVals(['風速', 'WS']).map(toNum).filter((n) => n !== null);
  const wx = String(readVals(['天氣現象', 'Wx']).find(Boolean) ?? '');
  if (!temps.length) return null;
  return {
    township: String(chosen.LocationName ?? chosen.locationName ?? ''),
    currentTemp: Number(temps[0].toFixed(1)),
    apparentTemp: apps.length ? Number(apps[0].toFixed(1)) : undefined,
    todayMax: Math.round(Math.max(...temps)),
    todayMin: Math.round(Math.min(...temps)),
    maxRainProb: pops.length ? Math.round(Math.max(...pops)) : 0,
    windSpeed: winds.length ? Number((winds[0] * 3.6).toFixed(1)) : undefined,
    weatherLabel: wx,
    weatherCode: cwaTextToWmoCode(wx),
    dataset: 'F-D0047-089',
  };
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS_HEADERS });
    }
    const apiKey = env.CWA_API_KEY;
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'CWA_API_KEY is not configured' }), {
        status: 500,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const url = new URL(request.url);
    const county = (url.searchParams.get('county') || '臺北市').replace(/台/g, '臺');
    const lat = Number(url.searchParams.get('lat') || 25.033);
    const lon = Number(url.searchParams.get('lon') || 121.5654);

    try {
      const [fcRaw, stAutoRaw, stMannedRaw, alertRaw] = await Promise.allSettled([
        fetchCwaCached('F-D0047-089', apiKey, 1800),
        fetchCwaCached('O-A0001-001', apiKey, 600),
        fetchCwaCached('O-A0003-001', apiKey, 600),
        fetchCwaCached('W-C0033-001', apiKey, 600),
      ]);

      let forecast = fcRaw.status === 'fulfilled' ? parseTownship(fcRaw.value, county, lat, lon) : null;
      if (!forecast) {
        const fb = await fetchCwaCached(`F-C0032-001?locationName=${encodeURIComponent(county)}`, apiKey, 1800);
        const loc = fb?.records?.location?.[0];
        const find = (n) => loc?.weatherElement?.find((e) => e.elementName === n)?.time?.[0]?.parameter?.parameterName;
        const maxT = toNum(find('MaxT'));
        const minT = toNum(find('MinT'));
        const pop = toNum(find('PoP'));
        const wx = String(find('Wx') ?? '');
        if (maxT !== null && minT !== null) {
          forecast = {
            todayMax: Math.round(maxT),
            todayMin: Math.round(minT),
            maxRainProb: pop !== null ? Math.round(pop) : 0,
            weatherLabel: wx,
            weatherCode: cwaTextToWmoCode(wx),
            dataset: 'F-C0032-001',
          };
        }
      }

      if (!forecast) {
        return new Response(JSON.stringify({ error: 'No forecast data available' }), {
          status: 502,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        });
      }

      const stA = stAutoRaw.status === 'fulfilled' ? pickNearestStation(stAutoRaw.value, lat, lon) : null;
      const stB = stMannedRaw.status === 'fulfilled' ? pickNearestStation(stMannedRaw.value, lat, lon) : null;
      const station = stA && stB ? (stA.distanceKm <= stB.distanceKm ? stA : stB) : stA || stB;
      const alerts = alertRaw.status === 'fulfilled' ? parseAlerts(alertRaw.value, county) : [];

      return new Response(
        JSON.stringify({
          county,
          ...forecast,
          currentTemp: station?.temp ?? forecast.currentTemp,
          humidity: station?.humidity ?? undefined,
          windSpeed: station?.windSpeed ?? forecast.windSpeed,
          station,
          alerts,
          updatedAt: new Date().toISOString(),
        }),
        {
          headers: {
            ...CORS_HEADERS,
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'public, max-age=300',
          },
        }
      );
    } catch (err) {
      return new Response(JSON.stringify({ error: String(err?.message || err) }), {
        status: 502,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }
  },
};
