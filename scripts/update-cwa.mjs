#!/usr/bin/env node
/**
 * DayStart (巴拉) — Automated Taiwan CWA Opendata Fetcher
 *
 * Runs securely inside GitHub Actions using `process.env.CWA_API_KEY`.
 * NEVER logs or writes the API key anywhere.
 * Outputs compact `public/data/cwa.json` for zero-quota static GitHub Pages consumption.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

const CWA_BASE = 'https://opendata.cwa.gov.tw/api/v1/rest/datastore';
const OUTPUT_PATH = path.resolve(process.cwd(), 'public', 'data', 'cwa.json');

const VALID_TW_COUNTIES = [
  '臺北市', '新北市', '桃園市', '臺中市', '臺南市', '高雄市',
  '基隆市', '新竹市', '新竹縣', '苗栗縣', '彰化縣', '南投縣',
  '雲林縣', '嘉義市', '嘉義縣', '屏東縣', '宜蘭縣', '花蓮縣',
  '臺東縣', '澎湖縣', '金門縣', '連江縣',
];

function sanitizeError(err) {
  const raw = err instanceof Error ? err.message : String(err);
  return raw.replace(/Authorization=[^&\s]+/gi, 'Authorization=[REDACTED]').replace(/CWA-[A-Za-z0-9-]+/g, '[REDACTED]');
}

function toNum(val) {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  // CWA uses -99 / -999 for missing sensor readings
  return Number.isFinite(n) && n > -90 ? n : null;
}

function normalizeCounty(name = '') {
  return String(name).trim().replace(/台/g, '臺');
}

function cwaTextToWmoCode(text = '') {
  const t = String(text);
  if (t.includes('雷')) return 95;
  if (t.includes('豪雨') || t.includes('大豪雨') || t.includes('超大豪雨') || t.includes('大雨')) return 65;
  if (t.includes('短暫陣雨') || t.includes('陣雨')) return 80;
  if (t.includes('雨')) return 61;
  if (t.includes('雪')) return 71;
  if (t.includes('霧')) return 45;
  if (t.includes('陰')) return 3;
  if (t.includes('多雲時晴') || t.includes('晴時多雲') || t.includes('多雲')) return 2;
  if (t.includes('晴')) return 0;
  return 2;
}

async function fetchDataset(datasetId, apiKey, timeoutMs = 20000) {
  const url = `${CWA_BASE}/${datasetId}?Authorization=${encodeURIComponent(apiKey)}&format=JSON`;
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) {
    throw new Error(`${datasetId} responded HTTP ${res.status}`);
  }
  return res.json();
}

// CWA may omit the offset on Taiwan local timestamps. The runner uses UTC.
function forecastTime(value) {
  if (typeof value !== 'string' || !value.trim()) return NaN;
  const stamp = value.trim().replace(' ', 'T');
  return Date.parse(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(stamp) ? stamp : stamp + '+08:00');
}

function parseTownshipForecasts(json, start, end) {
  const out = {};
  const groups = json?.records?.Locations ?? json?.records?.locations;
  if (!Array.isArray(groups) || !groups.length) return out;

  // Handle nested county groups (F-D0047-089 can return counties under one Taiwan group or multiple groups)
  for (const group of groups) {
    const gName = normalizeCounty(group.LocationsName ?? group.locationsName ?? '');
    const locations = group.Location ?? group.location ?? [];
    if (!Array.isArray(locations)) continue;

    for (const loc of locations) {
      const rawName = normalizeCounty(loc.LocationName ?? loc.locationName ?? '');
      // Check if location itself is a county/city (F-D0047-089 Taiwan-wide county/township dataset)
      const matchedCounty =
        VALID_TW_COUNTIES.find((c) => rawName === c) ||
        VALID_TW_COUNTIES.find((c) => gName.includes(c) || c.includes(gName));
      if (!matchedCounty) continue;

      const elements = loc.WeatherElement ?? loc.weatherElement ?? [];
      if (!Array.isArray(elements) || !elements.length) continue;

      const readVals = (keys, temperature = false) => {
        const el = elements.find((e) => {
          const en = String(e.ElementName ?? e.elementName ?? '').trim();
          // A substring match for 溫度 or T would also accept 體感溫度 or AT.
          return temperature ? keys.includes(en) : keys.some((k) => en === k || en.includes(k));
        });
        if (!el) return [];
        const times = el.Time ?? el.time ?? [];
        const windowItems = times.filter((t) => {
          const stamp = t.DataTime ?? t.StartTime ?? t.dataTime ?? t.startTime;
          const ms = forecastTime(stamp);
          if (ms >= start && ms < end) return true;
          // Keep ongoing precipitation/weather periods, never earlier temperatures.
          return !temperature && ms < start && forecastTime(t.EndTime ?? t.endTime) > start;
        });
        return windowItems.map((t) => {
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

      const temps = readVals(['溫度', '氣溫', 'Temperature', 'T'], true).map(toNum).filter((n) => n !== null);
      const apps = readVals(['體感溫度', 'AT']).map(toNum).filter((n) => n !== null);
      const pops = readVals(['3小時降雨機率', 'PoP6h', 'PoP', '降雨機率']).map(toNum).filter((n) => n !== null);
      const winds = readVals(['風速', 'WS']).map(toNum).filter((n) => n !== null);
      const wxList = readVals(['天氣現象', 'Wx']).map((v) => String(v ?? '').trim()).filter(Boolean);

      if (!temps.length) continue;

      const wxLabel = wxList[0] || '';
      const entry = {
        todayMax: Math.round(Math.max(...temps)),
        todayMin: Math.round(Math.min(...temps)),
        currentTemp: Number(temps[0].toFixed(1)),
        apparentTemp: apps.length ? Number(apps[0].toFixed(1)) : undefined,
        maxRainProb: pops.length ? Math.round(Math.max(...pops)) : 0,
        windSpeed: winds.length ? Number((winds[0] * 3.6).toFixed(1)) : undefined,
        weatherLabel: wxLabel,
        weatherCode: wxLabel ? cwaTextToWmoCode(wxLabel) : undefined,
        dataset: 'F-D0047-089',
      };

      const isTownship = rawName !== matchedCounty;
      if (!isTownship) {
        out[matchedCounty] = { ...entry, townships: out[matchedCounty]?.townships ?? [] };
      } else {
        const lat = toNum(loc.Latitude ?? loc.lat);
        const lon = toNum(loc.Longitude ?? loc.lon);
        if (!out[matchedCounty]) {
          out[matchedCounty] = { ...entry, townships: [] };
        }
        if (lat !== null && lon !== null) {
          out[matchedCounty].townships.push({
            name: rawName,
            lat: Number(lat.toFixed(4)),
            lon: Number(lon.toFixed(4)),
            ...entry,
          });
        }
      }
    }
  }

  return out;
}

function parseCounty36Hr(json, start, end) {
  const out = {};
  const locs = json?.records?.location;
  if (!Array.isArray(locs)) return out;

  for (const loc of locs) {
    const county = normalizeCounty(loc.locationName ?? '');
    if (!VALID_TW_COUNTIES.includes(county)) continue;
    const els = loc.weatherElement ?? [];
    // A period's extrema cannot be attributed to just part of that period.
    const getVals = (name) => (els.find(e => e.elementName === name)?.time ?? [])
      .filter(t => {
        const from = forecastTime(t.startTime);
        const to = forecastTime(t.endTime);
        return start <= from && from < to && to <= end;
      })
      .map(t => t.parameter?.parameterName);
    const numbers = name => getVals(name).map(toNum).filter(n => n !== null);
    const highs = numbers('MaxT');
    const lows = numbers('MinT');
    if (!highs.length || !lows.length) continue;
    const hi = Math.round(Math.max(...highs));
    const lo = Math.round(Math.min(...lows));
    if (lo > hi) continue;
    const pop = toNum(getVals('PoP')[0]);
    const wx = String(getVals('Wx')[0] ?? '').trim();
    out[county] = {
      todayMax: hi,
      todayMin: lo,
      maxRainProb: pop !== null ? Math.round(pop) : 0,
      weatherLabel: wx,
      weatherCode: wx ? cwaTextToWmoCode(wx) : undefined,
      dataset: 'F-C0032-001',
    };
  }
  return out;
}

function parseStations(json, existingIds) {
  const stations = json?.records?.Station;
  if (!Array.isArray(stations)) return [];

  const list = [];
  for (const s of stations) {
    const id = String(s.StationId ?? '').trim();
    if (id && existingIds.has(id)) continue;

    const county = normalizeCounty(s?.GeoInfo?.CountyName ?? '');
    if (!county) continue;

    const coords = s?.GeoInfo?.Coordinates?.[0];
    const lat = toNum(coords?.StationLatitude);
    const lon = toNum(coords?.StationLongitude);
    const temp = toNum(s?.WeatherElement?.AirTemperature);
    if (lat === null || lon === null || temp === null || temp < -15 || temp > 50) continue;

    const hum = toNum(s?.WeatherElement?.RelativeHumidity);
    const windMs = toNum(s?.WeatherElement?.WindSpeed);
    if (id) existingIds.add(id);

    list.push({
      id: id || undefined,
      name: String(s.StationName ?? '氣象測站').trim(),
      county,
      lat: Number(lat.toFixed(4)),
      lon: Number(lon.toFixed(4)),
      temp: Number(temp.toFixed(1)),
      humidity: hum !== null ? Math.round(Math.max(0, Math.min(100, hum))) : 70,
      windSpeed: windMs !== null ? Number((windMs * 3.6).toFixed(1)) : undefined,
      obsTime: s?.ObsTime?.DateTime || undefined,
    });
  }
  return list;
}

function parseAlerts(json) {
  const alertsByCounty = {};
  const locs = json?.records?.location;
  if (!Array.isArray(locs)) return alertsByCounty;

  for (const loc of locs) {
    const county = normalizeCounty(loc.locationName ?? '');
    const hazards = loc?.hazardConditions?.hazards;
    if (!Array.isArray(hazards) || !hazards.length) continue;

    const items = [];
    for (let i = 0; i < hazards.length; i++) {
      const h = hazards[i];
      const phenomena = String(h?.info?.phenomena ?? '').trim();
      const significance = String(h?.info?.significance ?? '特報').trim();
      if (!phenomena) continue;
      const isSevere =
        phenomena.includes('豪雨') ||
        phenomena.includes('颱風') ||
        phenomena.includes('強風') ||
        phenomena.includes('低溫') ||
        significance.includes('警報');
      items.push({
        id: `cwa-alert-${county}-${phenomena}-${i}`,
        phenomena,
        significance,
        county,
        startTime: h?.validTime?.startTime || undefined,
        endTime: h?.validTime?.endTime || undefined,
        description: `${county}發布「${phenomena}${significance}」`,
        severity: isSevere ? 'warning' : 'advisory',
      });
    }

    if (items.length) {
      alertsByCounty[county] = items;
    }
  }
  return alertsByCounty;
}

async function main() {
  const apiKey = (process.env.CWA_API_KEY || '').trim();
  if (!apiKey) {
    console.error('CWA_API_KEY secret is not configured. Skipping update without failing.');
    process.exit(0);
  }

  console.log('Fetching Taiwan CWA Opendata datasets...');

  const [townshipRes, county36Res, autoStRes, mannedStRes, alertRes] = await Promise.allSettled([
    fetchDataset('F-D0047-089', apiKey, 25000),
    fetchDataset('F-C0032-001', apiKey, 15000),
    fetchDataset('O-A0001-001', apiKey, 20000),
    fetchDataset('O-A0003-001', apiKey, 20000),
    fetchDataset('W-C0033-001', apiKey, 15000),
  ]);

  // Use one half-open window for every county and both forecast datasets.
  const start = Date.now();
  const end = start + 24 * 60 * 60 * 1000;
  console.log(`Temperature window: [${new Date(start).toISOString()}, ${new Date(end).toISOString()})`);
  let counties = {};
  if (townshipRes.status === 'fulfilled') {
    counties = parseTownshipForecasts(townshipRes.value, start, end);
    console.log(`Parsed F-D0047-089 counties: ${Object.keys(counties).length}`);
  } else {
    console.warn(`F-D0047-089 failed: ${sanitizeError(townshipRes.reason)}`);
  }

  if (county36Res.status === 'fulfilled') {
    const fb = parseCounty36Hr(county36Res.value, start, end);
    for (const [county, val] of Object.entries(fb)) {
      if (!counties[county]) {
        counties[county] = val;
      }
    }
    console.log(`Merged F-C0032-001 counties total: ${Object.keys(counties).length}`);
  } else {
    console.warn(`F-C0032-001 failed: ${sanitizeError(county36Res.reason)}`);
  }

  if (Object.keys(counties).length === 0) {
    console.error('No forecast data retrieved from CWA. Keeping existing cwa.json intact.');
    process.exit(1);
  }

  const seenStationIds = new Set();
  const stations = [];
  if (mannedStRes.status === 'fulfilled') {
    stations.push(...parseStations(mannedStRes.value, seenStationIds));
  } else {
    console.warn(`O-A0003-001 failed: ${sanitizeError(mannedStRes.reason)}`);
  }
  if (autoStRes.status === 'fulfilled') {
    stations.push(...parseStations(autoStRes.value, seenStationIds));
  } else {
    console.warn(`O-A0001-001 failed: ${sanitizeError(autoStRes.reason)}`);
  }
  console.log(`Collected valid stations: ${stations.length}`);

  const alerts = alertRes.status === 'fulfilled' ? parseAlerts(alertRes.value) : {};
  if (alertRes.status === 'rejected') {
    console.warn(`W-C0033-001 failed: ${sanitizeError(alertRes.reason)}`);
  }
  console.log(`Counties with active alerts: ${Object.keys(alerts).length}`);

  const payload = {
    schemaVersion: 1,
    updatedAt: new Date(start).toISOString(),
    provider: '交通部中央氣象署',
    counties,
    stations,
    alerts,
  };

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(payload), 'utf8');
  const stat = await fs.stat(OUTPUT_PATH);
  console.log(`Wrote public/data/cwa.json (${(stat.size / 1024).toFixed(1)} KB).`);
}

main().catch((err) => {
  console.error(`Fatal error: ${sanitizeError(err)}`);
  process.exit(1);
});
