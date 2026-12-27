import { CityLocation, CwaStationReading, WeatherAlert } from '../types';

export interface CwaBundle {
  county: string;
  township?: string;
  currentTemp?: number;
  apparentTemp?: number;
  humidity?: number;
  windSpeed?: number;
  todayMax: number;
  todayMin: number;
  maxRainProb: number;
  weatherCode?: number;
  weatherLabel?: string;
  dataset: string;
  station: CwaStationReading | null;
  alerts: WeatherAlert[];
  updatedAt: string;
  sourceMode: 'static-json' | 'proxy' | 'direct';
}

interface StaticCwaTownship {
  name: string;
  lat: number;
  lon: number;
  todayMax: number;
  todayMin: number;
  currentTemp?: number;
  apparentTemp?: number;
  maxRainProb: number;
  windSpeed?: number;
  weatherLabel?: string;
  weatherCode?: number;
  dataset?: string;
}

interface StaticCwaCountyEntry {
  todayMax: number;
  todayMin: number;
  currentTemp?: number;
  apparentTemp?: number;
  maxRainProb: number;
  windSpeed?: number;
  weatherLabel?: string;
  weatherCode?: number;
  dataset?: string;
  townships?: StaticCwaTownship[];
}

interface StaticCwaStation {
  id?: string;
  name: string;
  county: string;
  lat: number;
  lon: number;
  temp: number;
  humidity: number;
  windSpeed?: number;
  obsTime?: string;
}

interface StaticCwaSnapshot {
  schemaVersion?: number;
  updatedAt: string | null;
  provider?: string;
  counties?: Record<string, StaticCwaCountyEntry>;
  stations?: StaticCwaStation[];
  alerts?: Record<string, WeatherAlert[]>;
}

const STATIC_CWA_MAX_AGE_MS = 3 * 60 * 60 * 1000; // 3 hours staleness guard

const VALID_TW_COUNTIES = [
  '臺北市', '新北市', '桃園市', '臺中市', '臺南市', '高雄市',
  '基隆市', '新竹市', '新竹縣', '苗栗縣', '彰化縣', '南投縣',
  '雲林縣', '嘉義市', '嘉義縣', '屏東縣', '宜蘭縣', '花蓮縣',
  '臺東縣', '澎湖縣', '金門縣', '連江縣',
];

export function isTaiwanLocation(location: CityLocation): boolean {
  const country = (location.country || '').trim().toLowerCase();
  if (country === '台灣' || country === '臺灣' || country === 'taiwan' || country === 'tw') {
    return true;
  }
  const normalizedName = (location.name || '').replace(/台/g, '臺');
  if (VALID_TW_COUNTIES.some((c) => normalizedName.includes(c.slice(0, 2)))) {
    return true;
  }
  // Taiwan main island + Penghu + Kinmen + Matsu bounding box
  return (
    location.lat >= 21.7 &&
    location.lat <= 26.5 &&
    location.lon >= 118.0 &&
    location.lon <= 122.2
  );
}

export function matchTaiwanCounty(location: CityLocation): string | null {
  const name = (location.name || '').replace(/台/g, '臺');
  const region = (location.region || '').replace(/台/g, '臺');
  for (const county of VALID_TW_COUNTIES) {
    if (name === county || name.includes(county) || region === county || region.includes(county)) {
      return county;
    }
  }
  for (const county of VALID_TW_COUNTIES) {
    const prefix = county.slice(0, 2);
    if (name.includes(prefix) || region.includes(prefix)) {
      return county;
    }
  }
  // Fallback nearest county centroid for raw GPS coordinates in Taiwan
  if (isTaiwanLocation(location)) {
    const centroids: Array<{ county: string; lat: number; lon: number }> = [
      { county: '臺北市', lat: 25.033, lon: 121.5654 },
      { county: '新北市', lat: 25.012, lon: 121.4657 },
      { county: '基隆市', lat: 25.1276, lon: 121.7392 },
      { county: '桃園市', lat: 24.9936, lon: 121.301 },
      { county: '新竹市', lat: 24.8138, lon: 120.9675 },
      { county: '苗栗縣', lat: 24.5602, lon: 120.8214 },
      { county: '臺中市', lat: 24.1477, lon: 120.6736 },
      { county: '彰化縣', lat: 24.0518, lon: 120.5161 },
      { county: '南投縣', lat: 23.961, lon: 120.9719 },
      { county: '雲林縣', lat: 23.7092, lon: 120.4313 },
      { county: '嘉義市', lat: 23.4801, lon: 120.4491 },
      { county: '臺南市', lat: 22.9997, lon: 120.227 },
      { county: '高雄市', lat: 22.6273, lon: 120.3014 },
      { county: '屏東縣', lat: 22.5519, lon: 120.5488 },
      { county: '宜蘭縣', lat: 24.757, lon: 121.753 },
      { county: '花蓮縣', lat: 23.991, lon: 121.6112 },
      { county: '臺東縣', lat: 22.7583, lon: 121.1444 },
      { county: '澎湖縣', lat: 23.5711, lon: 119.5793 },
      { county: '金門縣', lat: 24.4493, lon: 118.3767 },
      { county: '連江縣', lat: 26.1505, lon: 119.9499 },
    ];
    let best = centroids[0];
    let bestD = Infinity;
    for (const c of centroids) {
      const d = Math.hypot(c.lat - location.lat, c.lon - location.lon);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return best.county;
  }
  return null;
}

export function cwaTextToWmoCode(text: string): number {
  const t = text || '';
  if (t.includes('雷')) return 95;
  if (t.includes('豪雨') || t.includes('大豪雨') || t.includes('超大豪雨')) return 65;
  if (t.includes('大雨')) return 65;
  if (t.includes('短暫陣雨') || t.includes('陣雨')) return 80;
  if (t.includes('雨')) return 61;
  if (t.includes('雪')) return 71;
  if (t.includes('霧')) return 45;
  if (t.includes('陰')) return 3;
  if (t.includes('多雲時晴') || t.includes('晴時多雲')) return 2;
  if (t.includes('多雲')) return 2;
  if (t.includes('晴')) return 0;
  return 2;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function readCache<T>(key: string, ttlMs: number): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { savedAt: number; data: T };
    if (Date.now() - parsed.savedAt > ttlMs) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, data: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), data }));
  } catch {
    // ignore quota errors
  }
}

function toFinite(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  // CWA uses -99 / -999 for missing sensor readings
  if (!Number.isFinite(n) || n <= -90) return null;
  return n;
}

function parseNearestStation(json: unknown, targetLat: number, targetLon: number): CwaStationReading | null {
  const root = json as { records?: { Station?: Array<Record<string, unknown>> } };
  const stations = root?.records?.Station;
  if (!Array.isArray(stations) || !stations.length) return null;

  let best: CwaStationReading | null = null;
  let bestDist = Infinity;

  for (const s of stations) {
    const geo = s.GeoInfo as {
      CountyName?: string;
      Coordinates?: Array<{ StationLatitude?: number | string; StationLongitude?: number | string }>;
    } | undefined;
    const coords = geo?.Coordinates?.[0];
    const sLat = toFinite(coords?.StationLatitude);
    const sLon = toFinite(coords?.StationLongitude);
    if (sLat === null || sLon === null) continue;

    const we = s.WeatherElement as {
      AirTemperature?: number | string;
      RelativeHumidity?: number | string;
      WindSpeed?: number | string;
    } | undefined;
    const temp = toFinite(we?.AirTemperature);
    if (temp === null || temp < -15 || temp > 50) continue;

    const dist = haversineKm(targetLat, targetLon, sLat, sLon);
    if (dist < bestDist) {
      bestDist = dist;
      const hum = toFinite(we?.RelativeHumidity);
      const windMs = toFinite(we?.WindSpeed);
      best = {
        name: String(s.StationName ?? '氣象測站'),
        stationId: s.StationId ? String(s.StationId) : undefined,
        county: String(geo?.CountyName ?? ''),
        distanceKm: Number(dist.toFixed(1)),
        temp: Number(temp.toFixed(1)),
        humidity: hum !== null ? Math.round(Math.max(0, Math.min(100, hum))) : 70,
        windSpeed: windMs !== null ? Number((windMs * 3.6).toFixed(1)) : undefined, // m/s -> km/h
        obsTime: (s.ObsTime as { DateTime?: string } | undefined)?.DateTime,
      };
    }
  }

  return best && best.distanceKm <= 65 ? best : null;
}

function parseCwaAlerts(json: unknown, county: string): WeatherAlert[] {
  const root = json as { records?: { location?: Array<Record<string, unknown>> } };
  const locs = root?.records?.location;
  if (!Array.isArray(locs)) return [];

  const target = locs.find((l) => String(l.locationName ?? '').replace(/台/g, '臺') === county);
  if (!target) return [];

  const hazardConditions = target.hazardConditions as {
    hazards?: Array<{
      info?: {
        language?: string;
        phenomena?: string;
        significance?: string;
      };
      validTime?: {
        startTime?: string;
        endTime?: string;
      };
    }>;
  } | undefined;

  const list = hazardConditions?.hazards;
  if (!Array.isArray(list)) return [];

  const out: WeatherAlert[] = [];
  for (let i = 0; i < list.length; i++) {
    const h = list[i];
    const phenomena = String(h?.info?.phenomena ?? '').trim();
    const significance = String(h?.info?.significance ?? '特報').trim();
    if (!phenomena) continue;
    const isSevere =
      phenomena.includes('豪雨') ||
      phenomena.includes('颱風') ||
      phenomena.includes('強風') ||
      phenomena.includes('低溫') ||
      significance.includes('警報');
    out.push({
      id: `cwa-alert-${county}-${phenomena}-${i}`,
      phenomena,
      significance,
      county,
      startTime: h?.validTime?.startTime,
      endTime: h?.validTime?.endTime,
      description: `${county}發布「${phenomena}${significance}」`,
      severity: isSevere ? 'warning' : 'advisory',
    });
  }
  return out;
}

function parseTownshipForecast(
  json: unknown,
  county: string,
  targetLat: number,
  targetLon: number
): Partial<CwaBundle> | null {
  interface CwaLocationGroup {
    LocationsName?: string;
    locationsName?: string;
    Location?: Array<Record<string, unknown>>;
    location?: Array<Record<string, unknown>>;
  }
  const root = json as {
    records?: {
      Locations?: CwaLocationGroup[];
      locations?: CwaLocationGroup[];
    };
  };
  const groups: CwaLocationGroup[] | undefined = root?.records?.Locations ?? root?.records?.locations;
  if (!Array.isArray(groups) || !groups.length) return null;

  const countyGroup = groups.find((g) => {
    const gName = String(g.LocationsName ?? g.locationsName ?? '').replace(/台/g, '臺');
    return gName.includes(county) || county.includes(gName);
  });
  const locList = countyGroup?.Location ?? countyGroup?.location ?? groups[0]?.Location ?? groups[0]?.location;
  if (!Array.isArray(locList) || !locList.length) return null;

  // Match nearest township inside the county by coordinates
  let chosen = locList[0];
  let bestDist = Infinity;
  for (const item of locList) {
    const lat = toFinite(item.Latitude ?? item.lat);
    const lon = toFinite(item.Longitude ?? item.lon);
    if (lat !== null && lon !== null) {
      const d = Math.hypot(lat - targetLat, lon - targetLon);
      if (d < bestDist) {
        bestDist = d;
        chosen = item;
      }
    }
  }

  const elements = (chosen.WeatherElement ?? chosen.weatherElement) as Array<Record<string, unknown>> | undefined;
  if (!Array.isArray(elements) || !elements.length) return null;

  const findValues = (names: string[]): string[] => {
    const el = elements.find((e) => {
      const en = String(e.ElementName ?? e.elementName ?? '').trim();
      return names.some((n) => en === n || en.includes(n));
    });
    if (!el) return [];
    const times = (el.Time ?? el.time) as Array<Record<string, unknown>> | undefined;
    if (!Array.isArray(times)) return [];
    // Next ~24 hours (8 x 3-hour blocks)
    return times.slice(0, 8).map((t) => {
      const vals = (t.ElementValue ?? t.elementValue) as Array<Record<string, unknown>> | undefined;
      if (!Array.isArray(vals) || !vals.length) return '';
      const first = vals[0];
      const v =
        first.Temperature ??
        first.ApparentTemperature ??
        first.ProbabilityOfPrecipitation ??
        first.WindSpeed ??
        first.Weather ??
        first.value ??
        Object.values(first)[0];
      return v !== undefined && v !== null ? String(v) : '';
    });
  };

  const temps = findValues(['溫度', 'T']).map(toFinite).filter((n): n is number => n !== null);
  const apps = findValues(['體感溫度', 'AT']).map(toFinite).filter((n): n is number => n !== null);
  const pops = findValues(['3小時降雨機率', 'PoP6h', 'PoP', '降雨機率'])
    .map(toFinite)
    .filter((n): n is number => n !== null);
  const winds = findValues(['風速', 'WS']).map(toFinite).filter((n): n is number => n !== null);
  const wxList = findValues(['天氣現象', 'Wx']).filter(Boolean);

  if (!temps.length) return null;

  const wxLabel = wxList[0] || '';
  return {
    township: String(chosen.LocationName ?? chosen.locationName ?? ''),
    currentTemp: Number(temps[0].toFixed(1)),
    apparentTemp: apps.length ? Number(apps[0].toFixed(1)) : undefined,
    todayMax: Math.round(Math.max(...temps)),
    todayMin: Math.round(Math.min(...temps)),
    maxRainProb: pops.length ? Math.round(Math.max(...pops)) : 0,
    windSpeed: winds.length ? Number((winds[0] * 3.6).toFixed(1)) : undefined,
    weatherLabel: wxLabel,
    weatherCode: wxLabel ? cwaTextToWmoCode(wxLabel) : undefined,
    dataset: 'F-D0047-089',
  };
}

function parseCounty36HrForecast(json: unknown): Partial<CwaBundle> | null {
  const root = json as { records?: { location?: Array<{ weatherElement?: Array<Record<string, unknown>> }> } };
  const loc = root?.records?.location?.[0];
  if (!loc?.weatherElement) return null;

  const getVal = (name: string) => {
    const el = loc.weatherElement?.find((e) => e.elementName === name) as {
      time?: Array<{ parameter?: { parameterName?: string } }>;
    } | undefined;
    return el?.time?.[0]?.parameter?.parameterName;
  };

  const maxT = toFinite(getVal('MaxT'));
  const minT = toFinite(getVal('MinT'));
  const pop = toFinite(getVal('PoP'));
  const wx = String(getVal('Wx') ?? '');

  if (maxT === null && minT === null) return null;
  const hi = Math.round(maxT ?? (minT ?? 22) + 4);
  const lo = Math.round(minT ?? hi - 4);
  return {
    todayMax: Math.max(hi, lo),
    todayMin: Math.min(hi, lo),
    maxRainProb: pop !== null ? Math.round(pop) : 0,
    weatherLabel: wx,
    weatherCode: wx ? cwaTextToWmoCode(wx) : undefined,
    dataset: 'F-C0032-001',
  };
}

/**
 * Resolve configured Edge Proxy URL (from build env `VITE_CWA_PROXY_URL` or user Settings override).
 * Never hardcode CWA_API_KEY in frontend code!
 */
export function resolveCwaProxyUrl(settingsProxyUrl?: string): string {
  const fromSettings = (settingsProxyUrl || '').trim();
  if (fromSettings) return fromSettings.replace(/\/+$/, '');
  const fromEnv = (import.meta.env.VITE_CWA_PROXY_URL as string | undefined) || '';
  return fromEnv.trim().replace(/\/+$/, '');
}

/**
 * Load zero-key static snapshot generated by GitHub Actions (`public/data/cwa.json`).
 * Automatically returns null if file is missing, empty, or older than 3 hours.
 */
async function fetchStaticCwaSnapshot(
  location: CityLocation,
  county: string
): Promise<{ bundle: CwaBundle | null; staleReason?: string }> {
  try {
    const res = await fetch(`./data/cwa.json`, { cache: 'no-cache', signal: AbortSignal.timeout(4500) });
    if (!res.ok) return { bundle: null, staleReason: '尚未建立 CWA 靜態資料' };
    const snap = (await res.json()) as StaticCwaSnapshot;
    if (!snap?.updatedAt) {
      return { bundle: null, staleReason: '尚未同步 CWA 資料（請先設定 GitHub Secret CWA_API_KEY）' };
    }
    const ageMs = Date.now() - new Date(snap.updatedAt).getTime();
    if (!Number.isFinite(ageMs) || ageMs > STATIC_CWA_MAX_AGE_MS) {
      return { bundle: null, staleReason: 'CWA 靜態資料已超過 3 小時未更新，自動降級 4 模型' };
    }

    const countyEntry = snap.counties?.[county];
    if (!countyEntry || countyEntry.todayMax === undefined || countyEntry.todayMin === undefined) {
      return { bundle: null, staleReason: `cwa.json 缺少 ${county} 預報資料` };
    }

    // Match nearest township if present
    let fc: StaticCwaTownship | StaticCwaCountyEntry = countyEntry;
    let townshipName: string | undefined;
    if (Array.isArray(countyEntry.townships) && countyEntry.townships.length > 0) {
      let best = countyEntry.townships[0];
      let bestD = Infinity;
      for (const tw of countyEntry.townships) {
        const d = Math.hypot(tw.lat - location.lat, tw.lon - location.lon);
        if (d < bestD) {
          bestD = d;
          best = tw;
        }
      }
      fc = best;
      townshipName = best.name;
    }

    // Match nearest valid weather station via Haversine distance
    let station: CwaStationReading | null = null;
    if (Array.isArray(snap.stations) && snap.stations.length > 0) {
      let bestDist = Infinity;
      for (const s of snap.stations) {
        if (!Number.isFinite(s.lat) || !Number.isFinite(s.lon) || !Number.isFinite(s.temp)) continue;
        const dist = haversineKm(location.lat, location.lon, s.lat, s.lon);
        if (dist < bestDist) {
          bestDist = dist;
          station = {
            name: s.name,
            stationId: s.id,
            county: s.county,
            distanceKm: Number(dist.toFixed(1)),
            temp: Number(s.temp.toFixed(1)),
            humidity: Math.round(Math.max(0, Math.min(100, s.humidity))),
            windSpeed: s.windSpeed,
            obsTime: s.obsTime,
          };
        }
      }
      if (station && station.distanceKm > 65) {
        station = null;
      }
    }

    const alerts = Array.isArray(snap.alerts?.[county]) ? snap.alerts![county] : [];

    return {
      bundle: {
        county,
        township: townshipName,
        currentTemp: station?.temp ?? fc.currentTemp,
        apparentTemp: fc.apparentTemp,
        humidity: station?.humidity,
        windSpeed: station?.windSpeed ?? fc.windSpeed,
        todayMax: Math.round(fc.todayMax),
        todayMin: Math.round(fc.todayMin),
        maxRainProb: Math.round(fc.maxRainProb ?? 0),
        weatherCode: fc.weatherCode,
        weatherLabel: fc.weatherLabel,
        dataset: fc.dataset || 'F-D0047-089',
        station,
        alerts,
        updatedAt: snap.updatedAt,
        sourceMode: 'static-json',
      },
    };
  } catch {
    return { bundle: null, staleReason: '無法讀取 cwa.json，自動降級 4 模型' };
  }
}

/**
 * Fetches full CWA Taiwan bundle in priority order:
 * 1. GitHub Actions static snapshot (`./data/cwa.json`) — free for all users, zero API key exposure
 * 2. Optional Edge Proxy URL (`VITE_CWA_PROXY_URL` or user Settings)
 * 3. Optional personal CWA API key in Settings (local-only fallback)
 */
export async function fetchCwaBundle(
  location: CityLocation,
  options: { apiKey?: string; proxyUrl?: string }
): Promise<{ bundle: CwaBundle | null; error?: string; isTaiwan: boolean }> {
  const isTw = isTaiwanLocation(location);
  if (!isTw) {
    return { bundle: null, isTaiwan: false, error: '非台灣地區（自動採用 4 模型融合）' };
  }

  const county = matchTaiwanCounty(location);
  if (!county) {
    return { bundle: null, isTaiwan: true, error: '無法對應台灣縣市名稱' };
  }

  // 1. Always try zero-key static GitHub Actions snapshot first
  const staticRes = await fetchStaticCwaSnapshot(location, county);
  if (staticRes.bundle) {
    return { bundle: staticRes.bundle, isTaiwan: true };
  }

  // 2. Fallback to Edge Proxy or local personal key if configured
  const proxyUrl = resolveCwaProxyUrl(options.proxyUrl);
  const apiKey = (options.apiKey || '').trim();
  if (!proxyUrl && !apiKey) {
    return {
      bundle: null,
      isTaiwan: true,
      error: staticRes.staleReason || '尚未同步 CWA 資料（自動降級 4 模型）',
    };
  }

  const cacheKey = `daystart_cwa_v2_${county}_${location.lat.toFixed(2)}_${location.lon.toFixed(2)}`;
  const cached = readCache<CwaBundle>(cacheKey, 10 * 60_000);
  if (cached) {
    return { bundle: cached, isTaiwan: true };
  }

  try {
    if (proxyUrl) {
      // Preferred secure Edge Function / Cloudflare Worker mode (CWA_API_KEY stays strictly server-side)
      const url = `${proxyUrl}?county=${encodeURIComponent(county)}&lat=${encodeURIComponent(
        String(location.lat)
      )}&lon=${encodeURIComponent(String(location.lon))}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
      if (!res.ok) throw new Error(`Proxy HTTP ${res.status}`);
      const json = (await res.json()) as Partial<CwaBundle>;
      if (json.todayMax === undefined || json.todayMin === undefined) {
        throw new Error('Proxy 回傳格式不完整');
      }
      const bundle: CwaBundle = {
        county: json.county || county,
        township: json.township,
        currentTemp: json.currentTemp,
        apparentTemp: json.apparentTemp,
        humidity: json.humidity,
        windSpeed: json.windSpeed,
        todayMax: Math.round(json.todayMax),
        todayMin: Math.round(json.todayMin),
        maxRainProb: Math.round(json.maxRainProb ?? 0),
        weatherCode: json.weatherCode,
        weatherLabel: json.weatherLabel,
        dataset: json.dataset || 'F-D0047-089',
        station: json.station ?? null,
        alerts: Array.isArray(json.alerts) ? json.alerts : [],
        updatedAt: json.updatedAt || new Date().toISOString(),
        sourceMode: 'proxy',
      };
      writeCache(cacheKey, bundle);
      return { bundle, isTaiwan: true };
    }

    // Direct user-supplied CWA Open Data API key mode (with parallel requests & 30m/10m caching)
    const base = 'https://opendata.cwa.gov.tw/api/v1/rest/datastore';
    const fcCacheKey = `daystart_cwa_fc_${county}`;
    let forecastPart = readCache<Partial<CwaBundle>>(fcCacheKey, 30 * 60_000);

    const [fcRes, stAutoRes, stMannedRes, alertRes] = await Promise.allSettled([
      forecastPart
        ? Promise.resolve(null)
        : fetch(`${base}/F-D0047-089?Authorization=${encodeURIComponent(apiKey)}&format=JSON`, {
            signal: AbortSignal.timeout(7500),
          }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`)))),
      fetch(`${base}/O-A0001-001?Authorization=${encodeURIComponent(apiKey)}&format=JSON`, {
        signal: AbortSignal.timeout(6500),
      }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`)))),
      fetch(`${base}/O-A0003-001?Authorization=${encodeURIComponent(apiKey)}&format=JSON`, {
        signal: AbortSignal.timeout(6500),
      }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`)))),
      fetch(`${base}/W-C0033-001?Authorization=${encodeURIComponent(apiKey)}&format=JSON`, {
        signal: AbortSignal.timeout(5500),
      }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`)))),
    ]);

    if (!forecastPart && fcRes.status === 'fulfilled' && fcRes.value) {
      forecastPart = parseTownshipForecast(fcRes.value, county, location.lat, location.lon);
    }

    // Fallback to lightweight F-C0032-001 if township endpoint timed out
    if (!forecastPart) {
      const fbRes = await fetch(
        `${base}/F-C0032-001?Authorization=${encodeURIComponent(apiKey)}&locationName=${encodeURIComponent(county)}`,
        { signal: AbortSignal.timeout(5500) }
      );
      if (fbRes.ok) {
        forecastPart = parseCounty36HrForecast(await fbRes.json());
      }
    }

    if (!forecastPart || forecastPart.todayMax === undefined || forecastPart.todayMin === undefined) {
      throw new Error('CWA 預報暫時無回應');
    }

    writeCache(fcCacheKey, forecastPart);

    // Choose nearest valid station between automatic (O-A0001-001) and manned (O-A0003-001)
    const stA = stAutoRes.status === 'fulfilled' ? parseNearestStation(stAutoRes.value, location.lat, location.lon) : null;
    const stB = stMannedRes.status === 'fulfilled' ? parseNearestStation(stMannedRes.value, location.lat, location.lon) : null;
    const station =
      stA && stB ? (stA.distanceKm <= stB.distanceKm ? stA : stB) : stA || stB || null;

    const alerts = alertRes.status === 'fulfilled' ? parseCwaAlerts(alertRes.value, county) : [];

    const bundle: CwaBundle = {
      county,
      township: forecastPart.township,
      currentTemp: station?.temp ?? forecastPart.currentTemp,
      apparentTemp: forecastPart.apparentTemp,
      humidity: station?.humidity ?? forecastPart.humidity,
      windSpeed: station?.windSpeed ?? forecastPart.windSpeed,
      todayMax: forecastPart.todayMax,
      todayMin: forecastPart.todayMin,
      maxRainProb: forecastPart.maxRainProb ?? 0,
      weatherCode: forecastPart.weatherCode,
      weatherLabel: forecastPart.weatherLabel,
      dataset: forecastPart.dataset || 'F-D0047-089',
      station,
      alerts,
      updatedAt: new Date().toISOString(),
      sourceMode: 'direct',
    };

    writeCache(cacheKey, bundle);
    return { bundle, isTaiwan: true };
  } catch (err) {
    return {
      bundle: null,
      isTaiwan: true,
      error: err instanceof Error ? err.message : 'CWA 連線失敗，已自動降級',
    };
  }
}
