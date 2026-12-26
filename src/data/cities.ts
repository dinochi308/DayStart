import { CityLocation } from '../types';

export const PRESET_CITIES: CityLocation[] = [
  { id: 'taipei', name: '台北市', region: '北台灣', country: '台灣', lat: 25.033, lon: 121.5654, timezone: 'Asia/Taipei' },
  { id: 'new-taipei', name: '新北市', region: '北台灣', country: '台灣', lat: 25.012, lon: 121.4657, timezone: 'Asia/Taipei' },
  { id: 'taoyuan', name: '桃園市', region: '北台灣', country: '台灣', lat: 24.9936, lon: 121.301, timezone: 'Asia/Taipei' },
  { id: 'hsinchu', name: '新竹市', region: '北台灣', country: '台灣', lat: 24.8138, lon: 120.9675, timezone: 'Asia/Taipei' },
  { id: 'taichung', name: '台中市', region: '中台灣', country: '台灣', lat: 24.1477, lon: 120.6736, timezone: 'Asia/Taipei' },
  { id: 'tainan', name: '台南市', region: '南台灣', country: '台灣', lat: 22.9997, lon: 120.227, timezone: 'Asia/Taipei' },
  { id: 'kaohsiung', name: '高雄市', region: '南台灣', country: '台灣', lat: 22.6273, lon: 120.3014, timezone: 'Asia/Taipei' },
  { id: 'yilan', name: '宜蘭縣', region: '東台灣', country: '台灣', lat: 24.757, lon: 121.753, timezone: 'Asia/Taipei' },
  { id: 'hualien', name: '花蓮縣', region: '東台灣', country: '台灣', lat: 23.991, lon: 121.6112, timezone: 'Asia/Taipei' },
  { id: 'taitung', name: '台東縣', region: '東台灣', country: '台灣', lat: 22.7583, lon: 121.1444, timezone: 'Asia/Taipei' },
  { id: 'tokyo', name: '東京', region: '關東', country: '日本', lat: 35.6762, lon: 139.6503, timezone: 'Asia/Tokyo' },
  { id: 'osaka', name: '大阪', region: '關西', country: '日本', lat: 34.6937, lon: 135.5023, timezone: 'Asia/Tokyo' },
  { id: 'seoul', name: '首爾', region: '首都圈', country: '韓國', lat: 37.5665, lon: 126.978, timezone: 'Asia/Seoul' },
  { id: 'hongkong', name: '香港', region: '香港', country: '香港', lat: 22.3193, lon: 114.1694, timezone: 'Asia/Hong_Kong' },
  { id: 'singapore', name: '新加坡', region: '新加坡', country: '新加坡', lat: 1.3521, lon: 103.8198, timezone: 'Asia/Singapore' },
  { id: 'san-francisco', name: '舊金山', region: '加州', country: '美國', lat: 37.7749, lon: -122.4194, timezone: 'America/Los_Angeles' },
];

export const DEFAULT_CITY = PRESET_CITIES[0];

export async function searchCitiesOnline(query: string): Promise<CityLocation[]> {
  const trimmed = query.trim();
  if (!trimmed) return PRESET_CITIES;

  const localMatches = PRESET_CITIES.filter(
    (c) =>
      c.name.includes(trimmed) ||
      c.region.includes(trimmed) ||
      c.country.includes(trimmed) ||
      c.id.toLowerCase().includes(trimmed.toLowerCase())
  );

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      trimmed
    )}&count=6&language=zh&format=json`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return localMatches;
    const data = await res.json();
    const remote: CityLocation[] = (data.results ?? []).map((r: Record<string, unknown>) => ({
      id: `geo-${r.id}`,
      name: String(r.name ?? ''),
      region: String(r.admin1 ?? ''),
      country: String(r.country ?? ''),
      lat: Number(r.latitude),
      lon: Number(r.longitude),
      timezone: String(r.timezone ?? 'Asia/Taipei'),
    }));

    // Merge without duplicates by approximate coordinates
    const merged = [...localMatches];
    for (const item of remote) {
      const exists = merged.some(
        (m) => Math.abs(m.lat - item.lat) < 0.08 && Math.abs(m.lon - item.lon) < 0.08
      );
      if (!exists) merged.push(item);
    }
    return merged;
  } catch {
    return localMatches;
  }
}

export function findNearestPresetCity(lat: number, lon: number): CityLocation {
  let best = PRESET_CITIES[0];
  let bestDist = Infinity;
  for (const city of PRESET_CITIES) {
    const d = Math.hypot(city.lat - lat, city.lon - lon);
    if (d < bestDist) {
      bestDist = d;
      best = city;
    }
  }
  if (bestDist < 0.45) return best;
  return {
    id: `gps-${lat.toFixed(2)}-${lon.toFixed(2)}`,
    name: '目前位置',
    region: `${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E`,
    country: '定位',
    lat,
    lon,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Taipei',
  };
}
