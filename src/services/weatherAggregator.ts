import {
  AggregatedWeather,
  CityLocation,
  DayForecastSummary,
  HourlyPoint,
  UserSettings,
  WeatherSourceReading,
} from '../types';
import { addDays, formatDateKey } from '../data/taiwanHolidays';
import { fetchCwaBundle, isTaiwanLocation } from './cwaService';

interface RawModelSeries {
  id: string;
  name: string;
  shortName: string;
  provider: string;
  weight: number;
  currentTemp: number;
  apparentTemp: number;
  humidity: number;
  windSpeed: number;
  weatherCode: number;
  isDay: boolean;
  hourly: HourlyPoint[];
  todayMax: number;
  todayMin: number;
  todayMaxRain: number;
  todayPrecipMm: number;
  todayCode: number;
  todayMaxWind: number;
  todayMaxUv: number | null;
  sunrise?: string;
  sunset?: string;
  tomorrowMax: number;
  tomorrowMin: number;
  tomorrowMaxRain: number;
  tomorrowPrecipMm: number;
  tomorrowCode: number;
  tomorrowMaxWind: number;
  tomorrowMaxUv: number | null;
}

export function weatherCodeToZh(code: number): { label: string; group: 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'storm' | 'snow' } {
  if (code === 0) return { label: '晴朗無雲', group: 'clear' };
  if (code === 1) return { label: '大致晴朗', group: 'clear' };
  if (code === 2) return { label: '多雲時晴', group: 'partly' };
  if (code === 3) return { label: '陰天多雲', group: 'cloudy' };
  if (code === 45 || code === 48) return { label: '起霧微濛', group: 'fog' };
  if (code >= 51 && code <= 57) return { label: '細雨毛毛', group: 'drizzle' };
  if (code >= 61 && code <= 65) return { label: code === 61 ? '小雨' : code === 63 ? '中雨' : '大雨', group: 'rain' };
  if (code >= 66 && code <= 67) return { label: '凍雨濕冷', group: 'rain' };
  if (code >= 71 && code <= 77) return { label: '降雪', group: 'snow' };
  if (code >= 80 && code <= 82) return { label: code === 80 ? '短暫陣雨' : '明顯陣雨', group: 'rain' };
  if (code >= 85 && code <= 86) return { label: '陣雪', group: 'snow' };
  if (code >= 95) return { label: '雷陣雨', group: 'storm' };
  return { label: '多雲', group: 'partly' };
}

/**
 * Unified threshold resolver so sky copy NEVER contradicts rain probability:
 * - rainProb < 15%: strictly clear / partly cloudy / cloudy (never "細雨" / "毛毛雨" / rain)
 * - 15% <= rainProb <= 40%: wet codes soften to "偶有零星飄雨"
 * - rainProb > 40%: normal rain / storm labels
 */
export function resolveWeatherDisplay(
  code: number,
  rainProb: number
): { label: string; group: 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'storm' | 'snow' } {
  const base = weatherCodeToZh(code);
  const isWetCode = base.group === 'drizzle' || base.group === 'rain' || base.group === 'storm';

  if (rainProb < 15) {
    if (isWetCode) {
      return code >= 61 ? { label: '陰天多雲', group: 'cloudy' } : { label: '多雲', group: 'partly' };
    }
    return base;
  }

  if (rainProb <= 40) {
    if (isWetCode) {
      return { label: '偶有零星飄雨', group: 'drizzle' };
    }
    return base;
  }

  // rainProb > 40%
  if (!isWetCode && base.group !== 'snow' && rainProb >= 60) {
    return { label: '多雲有雨', group: 'rain' };
  }
  return base;
}

function num(val: unknown, fallback = 0): number {
  if (val === null || val === undefined || val === '') return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function nullableNum(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

async function fetchOpenMeteoModel(
  location: CityLocation,
  config: { id: string; name: string; shortName: string; provider: string; modelParam?: string; weight: number },
  todayKey: string,
  tomorrowKey: string
): Promise<RawModelSeries> {
  const params = new URLSearchParams({
    latitude: String(location.lat),
    longitude: String(location.lon),
    timezone: location.timezone || 'auto',
    forecast_days: '3',
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day',
    hourly: 'temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,relative_humidity_2m,uv_index',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,uv_index_max,sunrise,sunset',
  });
  if (config.modelParam) {
    params.set('models', config.modelParam);
  }

  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();

  if (!data?.hourly?.time?.length) {
    throw new Error('缺少小時預報資料');
  }

  const hTimes: string[] = data.hourly.time;
  const hTemp: number[] = data.hourly.temperature_2m ?? [];
  const hApp: number[] = data.hourly.apparent_temperature ?? hTemp;
  const hRainProb: Array<number | null> = data.hourly.precipitation_probability ?? [];
  const hPrecip: number[] = data.hourly.precipitation ?? [];
  const hCode: number[] = data.hourly.weather_code ?? [];
  const hWind: number[] = data.hourly.wind_speed_10m ?? [];
  const hHum: number[] = data.hourly.relative_humidity_2m ?? [];
  const hUv: number[] = data.hourly.uv_index ?? [];

  const hourly: HourlyPoint[] = [];
  for (let i = 0; i < hTimes.length; i++) {
    const t = hTimes[i];
    if (!t.startsWith(todayKey) && !t.startsWith(tomorrowKey)) continue;
    const hour = Number(t.slice(11, 13));
    const precipMm = num(hPrecip[i], 0);
    // Some models (like ECMWF raw) occasionally return null for precipitation_probability; derive sensibly from mm & weather code
    const rawProb = hRainProb[i];
    const derivedProb =
      rawProb !== null && rawProb !== undefined && Number.isFinite(Number(rawProb))
        ? Number(rawProb)
        : precipMm >= 1.5
          ? 85
          : precipMm >= 0.3
            ? 60
            : precipMm > 0
              ? 35
              : num(hCode[i], 0) >= 51
                ? 55
                : 10;

    hourly.push({
      time: t,
      hour,
      temp: num(hTemp[i], 20),
      apparentTemp: num(hApp[i], num(hTemp[i], 20)),
      precipProb: Math.max(0, Math.min(100, Math.round(derivedProb))),
      precipMm: Math.max(0, Number(precipMm.toFixed(2))),
      weatherCode: num(hCode[i], 2),
      windSpeed: num(hWind[i], 8),
      humidity: num(hHum[i], 65),
      uvIndex: num(hUv[i], 0),
    });
  }

  const todayHourly = hourly.filter((p) => p.time.startsWith(todayKey));
  const tomorrowHourly = hourly.filter((p) => p.time.startsWith(tomorrowKey));

  const dTimes: string[] = data.daily?.time ?? [];
  const todayIdx = Math.max(0, dTimes.indexOf(todayKey));
  const tomorrowIdx = dTimes.indexOf(tomorrowKey) >= 0 ? dTimes.indexOf(tomorrowKey) : Math.min(1, dTimes.length - 1);

  const todayTemps = todayHourly.map((p) => p.temp);
  const tomorrowTemps = tomorrowHourly.map((p) => p.temp);

  const currentTemp = num(
    data.current?.temperature_2m,
    todayHourly[new Date().getHours()]?.temp ?? todayTemps[0] ?? 22
  );

  return {
    id: config.id,
    name: config.name,
    shortName: config.shortName,
    provider: config.provider,
    weight: config.weight,
    currentTemp,
    apparentTemp: num(data.current?.apparent_temperature, currentTemp),
    humidity: num(data.current?.relative_humidity_2m, 68),
    windSpeed: num(data.current?.wind_speed_10m, 10),
    weatherCode: num(data.current?.weather_code, todayHourly[new Date().getHours()]?.weatherCode ?? 2),
    isDay: data.current?.is_day !== undefined ? Boolean(data.current.is_day) : new Date().getHours() >= 6 && new Date().getHours() < 18,
    hourly,
    todayMax: num(data.daily?.temperature_2m_max?.[todayIdx], todayTemps.length ? Math.max(...todayTemps) : currentTemp + 3),
    todayMin: num(data.daily?.temperature_2m_min?.[todayIdx], todayTemps.length ? Math.min(...todayTemps) : currentTemp - 3),
    todayMaxRain: Math.max(
      num(data.daily?.precipitation_probability_max?.[todayIdx], 0),
      todayHourly.length ? Math.max(...todayHourly.map((p) => p.precipProb)) : 0
    ),
    todayPrecipMm: num(
      data.daily?.precipitation_sum?.[todayIdx],
      todayHourly.reduce((sum, p) => sum + p.precipMm, 0)
    ),
    todayCode: num(data.daily?.weather_code?.[todayIdx], num(data.current?.weather_code, 2)),
    todayMaxWind: num(data.daily?.wind_speed_10m_max?.[todayIdx], 15),
    todayMaxUv: nullableNum(data.daily?.uv_index_max?.[todayIdx]),
    sunrise: data.daily?.sunrise?.[todayIdx],
    sunset: data.daily?.sunset?.[todayIdx],
    tomorrowMax: num(data.daily?.temperature_2m_max?.[tomorrowIdx], tomorrowTemps.length ? Math.max(...tomorrowTemps) : currentTemp + 2),
    tomorrowMin: num(data.daily?.temperature_2m_min?.[tomorrowIdx], tomorrowTemps.length ? Math.min(...tomorrowTemps) : currentTemp - 3),
    tomorrowMaxRain: Math.max(
      num(data.daily?.precipitation_probability_max?.[tomorrowIdx], 0),
      tomorrowHourly.length ? Math.max(...tomorrowHourly.map((p) => p.precipProb)) : 0
    ),
    tomorrowPrecipMm: num(
      data.daily?.precipitation_sum?.[tomorrowIdx],
      tomorrowHourly.reduce((sum, p) => sum + p.precipMm, 0)
    ),
    tomorrowCode: num(data.daily?.weather_code?.[tomorrowIdx], 2),
    tomorrowMaxWind: num(data.daily?.wind_speed_10m_max?.[tomorrowIdx], 14),
    tomorrowMaxUv: nullableNum(data.daily?.uv_index_max?.[tomorrowIdx]),
  };
}

async function fetchAirQuality(location: CityLocation): Promise<{ aqi: number | null; pm25: number | null }> {
  try {
    const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${location.lat}&longitude=${location.lon}&current=us_aqi,pm2_5&timezone=${encodeURIComponent(
      location.timezone || 'auto'
    )}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return { aqi: null, pm25: null };
    const data = await res.json();
    return {
      aqi: data?.current?.us_aqi !== undefined ? Math.round(Number(data.current.us_aqi)) : null,
      pm25: data?.current?.pm2_5 !== undefined ? Number(Number(data.current.pm2_5).toFixed(1)) : null,
    };
  } catch {
    return { aqi: null, pm25: null };
  }
}

function weightedAverage(items: Array<{ value: number; weight: number }>): number {
  const totalW = items.reduce((s, i) => s + i.weight, 0);
  if (totalW <= 0) return items[0]?.value ?? 0;
  return items.reduce((s, i) => s + i.value * i.weight, 0) / totalW;
}

/**
 * Enhanced rain sensitivity blend:
 * When CWA or any high-weight model (>= 0.20) predicts showers / >= 45% rain probability,
 * increase upper-weighted sensitivity to prevent unexpected rainouts.
 */
function blendRainProbability(items: Array<{ value: number; weight: number; isHighPriority?: boolean }>): number {
  if (!items.length) return 0;
  const mean = weightedAverage(items);
  const maxVal = Math.max(...items.map((i) => i.value));
  const highPriorityRain = items.some((i) => i.isHighPriority && i.value >= 45);
  if (highPriorityRain || (maxVal >= 45 && maxVal - mean >= 15)) {
    const boostFactor = highPriorityRain ? 0.44 : 0.38;
    return Math.round(Math.min(100, mean * (1 - boostFactor) + maxVal * boostFactor));
  }
  return Math.round(mean);
}

function pickConsensusWeatherCode(codes: Array<{ code: number; weight: number }>): number {
  if (!codes.length) return 2;
  // If any high-weight model predicts storm or rain and overall rain weight >= 0.35, prefer rain code
  const rainWeight = codes.filter((c) => c.code >= 51).reduce((s, c) => s + c.weight, 0);
  const totalW = codes.reduce((s, c) => s + c.weight, 0);
  if (rainWeight / (totalW || 1) >= 0.38) {
    const rainCodes = codes.filter((c) => c.code >= 51).sort((a, b) => b.code - a.code);
    return rainCodes[0].code;
  }
  // Otherwise pick the highest weight code
  const map = new Map<number, number>();
  for (const c of codes) {
    map.set(c.code, (map.get(c.code) ?? 0) + c.weight);
  }
  let bestCode = codes[0].code;
  let bestW = -1;
  for (const [code, w] of map.entries()) {
    if (w > bestW) {
      bestW = w;
      bestCode = code;
    }
  }
  return bestCode;
}

function buildFallbackWeather(location: CityLocation, todayKey: string, tomorrowKey: string, sources: WeatherSourceReading[]): AggregatedWeather {
  const month = new Date().getMonth() + 1;
  const isSummer = month >= 6 && month <= 9;
  const isWinter = month === 12 || month <= 2;
  const baseMin = isSummer ? 26 : isWinter ? 15 : 20;
  const baseMax = isSummer ? 33 : isWinter ? 21 : 26;

  const makeHourly = (dateKey: string): HourlyPoint[] =>
    Array.from({ length: 24 }, (_, hour) => {
      const curve = Math.sin(((hour - 5) / 24) * Math.PI * 2);
      const t = Number(((baseMin + baseMax) / 2 + ((baseMax - baseMin) / 2) * curve).toFixed(1));
      const rainProb = hour >= 14 && hour <= 18 ? 35 : 15;
      return {
        time: `${dateKey}T${String(hour).padStart(2, '0')}:00`,
        hour,
        temp: t,
        apparentTemp: Number((t - 0.5).toFixed(1)),
        precipProb: rainProb,
        precipMm: rainProb >= 35 ? 0.2 : 0,
        weatherCode: rainProb >= 35 ? 2 : 1,
        windSpeed: 11,
        humidity: 68,
        uvIndex: hour >= 10 && hour <= 15 ? 5 : 1,
      };
    });

  const hourlyToday = makeHourly(todayKey);
  const hourlyTomorrow = makeHourly(tomorrowKey);
  const nowHour = new Date().getHours();
  const cur = hourlyToday[nowHour] ?? hourlyToday[9];

  return {
    location,
    fetchedAt: new Date().toISOString(),
    isFallback: true,
    current: {
      temp: cur.temp,
      apparentTemp: cur.apparentTemp,
      humidity: cur.humidity,
      windSpeed: cur.windSpeed,
      weatherCode: cur.weatherCode,
      isDay: nowHour >= 6 && nowHour < 18,
      uvIndex: cur.uvIndex,
      aqi: 42,
      pm25: 11.2,
    },
    today: {
      date: todayKey,
      maxTemp: baseMax,
      minTemp: baseMin,
      maxRainProb: 35,
      totalPrecipMm: 0.4,
      weatherCode: 2,
      maxWindSpeed: 14,
      maxUvIndex: 5,
    },
    tomorrow: {
      date: tomorrowKey,
      maxTemp: baseMax - 1,
      minTemp: baseMin,
      maxRainProb: 25,
      totalPrecipMm: 0.1,
      weatherCode: 1,
      maxWindSpeed: 12,
      maxUvIndex: 5,
    },
    hourlyToday,
    hourlyTomorrow,
    sources,
    confidence: 60,
    tempSpread: 0,
    rainSpread: 0,
  };
}

export async function fetchAggregatedWeather(
  location: CityLocation,
  sourceConfig: UserSettings['sources']
): Promise<AggregatedWeather> {
  const todayKey = formatDateKey(new Date());
  const tomorrowKey = addDays(todayKey, 1);
  const isTw = isTaiwanLocation(location);
  const cwaEnabled = sourceConfig.cwa ?? true;

  // Base weights for 4-model fallback (sum = 1.00)
  // When Taiwan + CWA is valid, weights upgrade automatically to 5-source spec:
  // CWA 30% + ECMWF 25% + JMA 20% + NOAA GFS 13% + Open-Meteo 12%
  const modelConfigs = [
    {
      id: 'ecmwf',
      enabled: sourceConfig.ecmwf,
      name: '歐洲中期天氣預報中心 (ECMWF)',
      shortName: 'ECMWF 歐洲模式',
      provider: 'ECMWF IFS 0.25°',
      modelParam: 'ecmwf_ifs025',
      weight4: 0.34,
      weight5: 0.25,
    },
    {
      id: 'jma',
      enabled: sourceConfig.jma,
      name: '日本氣象廳數值模式 (JMA)',
      shortName: 'JMA 日本氣象廳',
      provider: 'JMA Seamless',
      modelParam: 'jma_seamless',
      weight4: 0.30,
      weight5: 0.20,
    },
    {
      id: 'gfs',
      enabled: sourceConfig.gfs,
      name: '美國國家海洋暨大氣總署 (NOAA GFS)',
      shortName: 'NOAA GFS',
      provider: 'GFS Seamless',
      modelParam: 'gfs_seamless',
      weight4: 0.18,
      weight5: 0.13,
    },
    {
      id: 'bestMatch',
      enabled: sourceConfig.bestMatch,
      name: 'Open-Meteo 區域融合網格',
      shortName: '區域高解析融合',
      provider: 'Open-Meteo Best Match',
      modelParam: undefined,
      weight4: 0.18,
      weight5: 0.12,
    },
  ];

  // Ensure at least one international model is active
  const activeConfigs = modelConfigs.filter((m) => m.enabled);
  const toQuery = activeConfigs.length ? activeConfigs : [modelConfigs[3]];

  const [modelResults, aqiRes, cwaResult] = await Promise.all([
    Promise.allSettled(
      toQuery.map((cfg) =>
        fetchOpenMeteoModel(
          location,
          { id: cfg.id, name: cfg.name, shortName: cfg.shortName, provider: cfg.provider, modelParam: cfg.modelParam, weight: cfg.weight4 },
          todayKey,
          tomorrowKey
        )
      )
    ),
    fetchAirQuality(location),
    isTw && cwaEnabled
      ? fetchCwaBundle(location, {
          apiKey: sourceConfig.cwaApiKey,
          proxyUrl: sourceConfig.cwaProxyUrl,
        })
      : Promise.resolve({ bundle: null, isTaiwan: isTw, error: !cwaEnabled ? '已手動關閉' : '非台灣地區（自動採用 4 模型融合）' }),
  ]);

  const cwaBundle = cwaResult.bundle;
  const cwaActive = Boolean(isTw && cwaEnabled && cwaBundle);

  // Build valid international model list using exact 5-source or 4-source base weights
  const rawValidModels: RawModelSeries[] = [];
  const rawSourceMap = new Map<string, WeatherSourceReading>();

  for (const cfg of modelConfigs) {
    const baseW = cwaActive ? cfg.weight5 : cfg.weight4;
    if (!cfg.enabled && toQuery.every((q) => q.id !== cfg.id)) {
      rawSourceMap.set(cfg.id, {
        id: cfg.id,
        name: cfg.name,
        shortName: cfg.shortName,
        provider: cfg.provider,
        status: 'disabled',
        weight: baseW,
      });
      continue;
    }
    const idx = toQuery.findIndex((q) => q.id === cfg.id);
    const settled = modelResults[idx];
    if (settled?.status === 'fulfilled') {
      const m = { ...settled.value, weight: baseW };
      rawValidModels.push(m);
      rawSourceMap.set(cfg.id, {
        id: m.id,
        name: m.name,
        shortName: m.shortName,
        provider: m.provider,
        status: 'ok',
        weight: baseW,
        currentTemp: Number(m.currentTemp.toFixed(1)),
        todayMax: Math.round(m.todayMax),
        todayMin: Math.round(m.todayMin),
        maxRainProb: Math.round(m.todayMaxRain),
        weatherCode: m.weatherCode,
        updatedAt: new Date().toISOString(),
      });
    } else {
      rawSourceMap.set(cfg.id, {
        id: cfg.id,
        name: cfg.name,
        shortName: cfg.shortName,
        provider: cfg.provider,
        status: 'error',
        weight: baseW,
        errorMessage: settled?.status === 'rejected' ? String(settled.reason?.message || '連線逾時') : '無回應',
      });
    }
  }

  // Dynamically re-normalize active weights so total active weight strictly equals 100%
  const cwaBaseWeight = 0.30;
  const activeWeightSum =
    rawValidModels.reduce((sum, m) => sum + m.weight, 0) + (cwaActive ? cwaBaseWeight : 0);

  const normalizedModels: RawModelSeries[] =
    activeWeightSum > 0
      ? rawValidModels.map((m) => ({ ...m, weight: m.weight / activeWeightSum }))
      : rawValidModels;

  const cwaWeight = cwaActive && activeWeightSum > 0 ? cwaBaseWeight / activeWeightSum : cwaBaseWeight;

  // Build ordered source readings (CWA FIRST on top when in Taiwan!)
  const sourceReadings: WeatherSourceReading[] = [];
  let cwaReading: WeatherSourceReading | null = null;

  if (isTw) {
    if (cwaActive && cwaBundle) {
      const stationSuffix = cwaBundle.station
        ? `（${cwaBundle.station.name} ${cwaBundle.station.distanceKm}km）`
        : '';
      cwaReading = {
        id: 'cwa',
        name: '交通部中央氣象署 (CWA)',
        shortName: 'CWA 中央氣象署',
        provider: `鄉鎮預報＋即時測站校準${stationSuffix}`,
        status: 'ok',
        weight: cwaWeight,
        currentTemp: cwaBundle.currentTemp,
        todayMax: cwaBundle.todayMax,
        todayMin: cwaBundle.todayMin,
        maxRainProb: cwaBundle.maxRainProb,
        weatherCode: cwaBundle.weatherCode,
        updatedAt: cwaBundle.updatedAt,
        stationName: cwaBundle.station?.name,
        stationDistanceKm: cwaBundle.station?.distanceKm,
        dataset: cwaBundle.dataset,
      };
    } else {
      cwaReading = {
        id: 'cwa',
        name: '交通部中央氣象署 (CWA)',
        shortName: 'CWA 中央氣象署',
        provider: '鄉鎮預報＋即時測站校準',
        status: !cwaEnabled ? 'disabled' : 'error',
        weight: 0.30,
        errorMessage: cwaResult.error || '暫時無回應，已自動降級為 4 模型融合',
      };
    }
    sourceReadings.push(cwaReading);
  }

  for (const cfg of modelConfigs) {
    const item = rawSourceMap.get(cfg.id);
    if (!item) continue;
    if (item.status === 'ok' && activeWeightSum > 0) {
      sourceReadings.push({ ...item, weight: item.weight / activeWeightSum });
    } else {
      sourceReadings.push({ ...item, weight: cwaActive ? cfg.weight5 : cfg.weight4 });
    }
  }

  if (normalizedModels.length === 0) {
    return {
      ...buildFallbackWeather(location, todayKey, tomorrowKey, sourceReadings),
      isTaiwan: isTw,
      cwaActive: false,
      cwaStation: null,
      alerts: cwaBundle?.alerts ?? [],
    };
  }

  // Merge hourly data by timestamp across valid international models
  const mergeHourlyForDate = (dateKey: string): HourlyPoint[] => {
    const out: HourlyPoint[] = [];
    for (let hour = 0; hour < 24; hour++) {
      const stamp = `${dateKey}T${String(hour).padStart(2, '0')}:00`;
      const matches = normalizedModels
        .map((m) => ({ model: m, point: m.hourly.find((p) => p.time === stamp) }))
        .filter((x): x is { model: RawModelSeries; point: HourlyPoint } => Boolean(x.point));

      if (!matches.length) continue;

      out.push({
        time: stamp,
        hour,
        temp: Number(weightedAverage(matches.map((x) => ({ value: x.point.temp, weight: x.model.weight }))).toFixed(1)),
        apparentTemp: Number(
          weightedAverage(matches.map((x) => ({ value: x.point.apparentTemp, weight: x.model.weight }))).toFixed(1)
        ),
        precipProb: blendRainProbability(
          matches.map((x) => ({
            value: x.point.precipProb,
            weight: x.model.weight,
            isHighPriority: x.model.weight >= 0.2,
          }))
        ),
        precipMm: Number(
          weightedAverage(matches.map((x) => ({ value: x.point.precipMm, weight: x.model.weight }))).toFixed(2)
        ),
        weatherCode: pickConsensusWeatherCode(matches.map((x) => ({ code: x.point.weatherCode, weight: x.model.weight }))),
        windSpeed: Number(
          weightedAverage(matches.map((x) => ({ value: x.point.windSpeed, weight: x.model.weight }))).toFixed(1)
        ),
        humidity: Math.round(weightedAverage(matches.map((x) => ({ value: x.point.humidity, weight: x.model.weight })))),
        uvIndex: Number(
          weightedAverage(matches.map((x) => ({ value: x.point.uvIndex, weight: x.model.weight }))).toFixed(1)
        ),
      });
    }
    return out;
  };

  const hourlyToday = mergeHourlyForDate(todayKey);
  const hourlyTomorrow = mergeHourlyForDate(tomorrowKey);

  const cwaValid = cwaActive && cwaReading?.status === 'ok' ? cwaReading : null;

  const todayMaxItems = [
    ...normalizedModels.map((m) => ({ value: m.todayMax, weight: m.weight })),
    ...(cwaValid?.todayMax !== undefined ? [{ value: cwaValid.todayMax, weight: cwaValid.weight }] : []),
  ];
  const todayMinItems = [
    ...normalizedModels.map((m) => ({ value: m.todayMin, weight: m.weight })),
    ...(cwaValid?.todayMin !== undefined ? [{ value: cwaValid.todayMin, weight: cwaValid.weight }] : []),
  ];
  const todayRainItems = [
    ...normalizedModels.map((m) => ({
      value: m.todayMaxRain,
      weight: m.weight,
      isHighPriority: m.weight >= 0.2,
    })),
    ...(cwaValid?.maxRainProb !== undefined
      ? [{ value: cwaValid.maxRainProb, weight: cwaValid.weight, isHighPriority: true }]
      : []),
  ];
  const todayCodeItems = [
    ...normalizedModels.map((m) => ({ code: m.todayCode, weight: m.weight })),
    ...(cwaValid?.weatherCode !== undefined ? [{ code: cwaValid.weatherCode, weight: cwaValid.weight }] : []),
  ];

  const todayUvItems = normalizedModels
    .filter((m) => m.todayMaxUv !== null)
    .map((m) => ({ value: m.todayMaxUv as number, weight: m.weight }));
  const tomorrowUvItems = normalizedModels
    .filter((m) => m.tomorrowMaxUv !== null)
    .map((m) => ({ value: m.tomorrowMaxUv as number, weight: m.weight }));

  const todaySummary: DayForecastSummary = {
    date: todayKey,
    maxTemp: Math.round(weightedAverage(todayMaxItems)),
    minTemp: Math.round(weightedAverage(todayMinItems)),
    maxRainProb: blendRainProbability(todayRainItems),
    totalPrecipMm: Number(
      weightedAverage(normalizedModels.map((m) => ({ value: m.todayPrecipMm, weight: m.weight }))).toFixed(1)
    ),
    weatherCode: pickConsensusWeatherCode(todayCodeItems),
    maxWindSpeed: Math.round(
      weightedAverage([
        ...normalizedModels.map((m) => ({ value: m.todayMaxWind, weight: m.weight })),
        ...(cwaBundle?.windSpeed !== undefined ? [{ value: cwaBundle.windSpeed, weight: cwaWeight }] : []),
      ])
    ),
    maxUvIndex: Number((todayUvItems.length ? weightedAverage(todayUvItems) : 3).toFixed(1)),
    sunrise: normalizedModels.find((m) => m.sunrise)?.sunrise,
    sunset: normalizedModels.find((m) => m.sunset)?.sunset,
  };

  const tomorrowSummary: DayForecastSummary = {
    date: tomorrowKey,
    maxTemp: Math.round(weightedAverage(normalizedModels.map((m) => ({ value: m.tomorrowMax, weight: m.weight })))),
    minTemp: Math.round(weightedAverage(normalizedModels.map((m) => ({ value: m.tomorrowMin, weight: m.weight })))),
    maxRainProb: blendRainProbability(
      normalizedModels.map((m) => ({
        value: m.tomorrowMaxRain,
        weight: m.weight,
        isHighPriority: m.weight >= 0.2,
      }))
    ),
    totalPrecipMm: Number(
      weightedAverage(normalizedModels.map((m) => ({ value: m.tomorrowPrecipMm, weight: m.weight }))).toFixed(1)
    ),
    weatherCode: pickConsensusWeatherCode(normalizedModels.map((m) => ({ code: m.tomorrowCode, weight: m.weight }))),
    maxWindSpeed: Math.round(weightedAverage(normalizedModels.map((m) => ({ value: m.tomorrowMaxWind, weight: m.weight })))),
    maxUvIndex: Number((tomorrowUvItems.length ? weightedAverage(tomorrowUvItems) : 3).toFixed(1)),
  };

  // Blend current temperature & humidity with nearest CWA automatic/manned weather station when valid
  const curTempItems = [
    ...normalizedModels.map((m) => ({ value: m.currentTemp, weight: m.weight })),
    ...(cwaValid?.currentTemp !== undefined ? [{ value: cwaValid.currentTemp, weight: cwaValid.weight }] : []),
  ];
  const curHumidityItems = [
    ...normalizedModels.map((m) => ({ value: m.humidity, weight: m.weight })),
    ...(cwaBundle?.station?.humidity !== undefined
      ? [{ value: cwaBundle.station.humidity, weight: cwaWeight }]
      : []),
  ];
  const curWindItems = [
    ...normalizedModels.map((m) => ({ value: m.windSpeed, weight: m.weight })),
    ...(cwaBundle?.windSpeed !== undefined ? [{ value: cwaBundle.windSpeed, weight: cwaWeight }] : []),
  ];
  const curApparentItems = [
    ...normalizedModels.map((m) => ({ value: m.apparentTemp, weight: m.weight })),
    ...(cwaBundle?.apparentTemp !== undefined ? [{ value: cwaBundle.apparentTemp, weight: cwaWeight }] : []),
  ];

  const curTemp = Number(weightedAverage(curTempItems).toFixed(1));
  const curApparent = Number(weightedAverage(curApparentItems).toFixed(1));

  // Measure cross-model consensus confidence
  const allCurrentTemps = curTempItems.map((i) => i.value);
  const allRainProbs = todayRainItems.map((i) => i.value);
  const tempSpread = Number((Math.max(...allCurrentTemps) - Math.min(...allCurrentTemps)).toFixed(1));
  const rainSpread = Math.round(Math.max(...allRainProbs) - Math.min(...allRainProbs));
  const sourceCountBonus = Math.min(12, (normalizedModels.length + (cwaValid ? 1 : 0) - 1) * 3);
  const confidence = Math.max(
    64,
    Math.min(99, Math.round(91 + sourceCountBonus - tempSpread * 3.6 - rainSpread * 0.2))
  );

  const nowHour = new Date().getHours();
  const currentUv = hourlyToday.find((h) => h.hour === nowHour)?.uvIndex ?? 0;

  return {
    location,
    fetchedAt: new Date().toISOString(),
    isFallback: false,
    current: {
      temp: curTemp,
      apparentTemp: curApparent,
      humidity: Math.round(weightedAverage(curHumidityItems)),
      windSpeed: Number(weightedAverage(curWindItems).toFixed(1)),
      weatherCode: pickConsensusWeatherCode(
        cwaValid?.weatherCode !== undefined
          ? [...normalizedModels.map((m) => ({ code: m.weatherCode, weight: m.weight })), { code: cwaValid.weatherCode, weight: cwaValid.weight }]
          : normalizedModels.map((m) => ({ code: m.weatherCode, weight: m.weight }))
      ),
      isDay: normalizedModels[0].isDay,
      uvIndex: currentUv,
      aqi: aqiRes.aqi,
      pm25: aqiRes.pm25,
    },
    today: todaySummary,
    tomorrow: tomorrowSummary,
    hourlyToday,
    hourlyTomorrow,
    sources: sourceReadings,
    confidence,
    tempSpread,
    rainSpread,
    isTaiwan: isTw,
    cwaActive: Boolean(cwaValid),
    cwaStation: cwaBundle?.station ?? null,
    alerts: cwaBundle?.alerts ?? [],
  };
}
