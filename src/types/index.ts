export type TabId = 'today' | 'schedule' | 'settings';

export type ThemeMode = 'auto' | 'light' | 'dark';

export type DarkPalette = 'warm-slate' | 'forest' | 'dusk-plum' | 'obsidian' | 'midnight';

export type SeasonKey = 'spring' | 'summer' | 'autumn' | 'winter';

export type SeasonPreview = 'auto' | SeasonKey;

export type WeatherFxPreview = 'auto' | 'clear' | 'cloudy' | 'rain' | 'storm' | 'snow';

export type EffectPreview = 'auto' | 'spring' | 'summer' | 'autumn' | 'winter' | 'light-rain' | 'heavy-storm';

export type CapybaraMood =
  | 'sunny'
  | 'rainbow'
  | 'rainy'
  | 'storm'
  | 'windy'
  | 'air-quality'
  | 'cold'
  | 'puffer'
  | 'autumn'
  | 'hot'
  | 'summer-float'
  | 'cozy-home'
  | 'holiday-outing'
  | 'bed-holiday'
  | 'commute'
  | 'cafe'
  | 'party'
  | 'notify-bell'
  | 'blanket'
  | 'phone'
  | 'yawn'
  | 'sleepy'
  | 'eating'
  | 'roll'
  | 'thermo';

export type ColdSensitivity = 'cold' | 'normal' | 'warm';

export type WorkMode = 'red-day-off' | 'shift';

export type ShiftCode = 'morning' | 'afternoon' | 'night' | 'overnight' | 'off' | 'leave' | 'remote';

export interface CityLocation {
  id: string;
  name: string;
  region: string;
  country: string;
  lat: number;
  lon: number;
  timezone: string;
}

export interface HourlyPoint {
  time: string; // ISO string or YYYY-MM-DDTHH:00
  hour: number;
  temp: number;
  apparentTemp: number;
  precipProb: number; // 0-100
  precipMm: number;
  weatherCode: number;
  windSpeed: number; // km/h
  humidity: number; // 0-100
  uvIndex: number;
}

export interface WeatherAlert {
  id: string;
  phenomena: string; // e.g. 豪雨、大雨、低溫、陸上強風、濃霧
  significance: string; // e.g. 特報、警報
  county: string;
  startTime?: string;
  endTime?: string;
  description?: string;
  severity: 'warning' | 'advisory' | 'info';
}

export interface CwaStationReading {
  name: string;
  stationId?: string;
  county: string;
  distanceKm: number;
  temp: number;
  humidity: number;
  windSpeed?: number;
  obsTime?: string;
}

export interface WeatherSourceReading {
  id: string;
  name: string;
  shortName: string;
  provider: string;
  status: 'ok' | 'error' | 'disabled';
  weight: number;
  currentTemp?: number;
  todayMax?: number;
  todayMin?: number;
  maxRainProb?: number;
  weatherCode?: number;
  updatedAt?: string;
  errorMessage?: string;
  stationName?: string;
  stationDistanceKm?: number;
  dataset?: string;
}

export interface DayForecastSummary {
  date: string; // YYYY-MM-DD
  maxTemp: number;
  minTemp: number;
  maxRainProb: number;
  totalPrecipMm: number;
  weatherCode: number;
  maxWindSpeed: number;
  maxUvIndex: number;
  sunrise?: string;
  sunset?: string;
}

export interface WeekDay {
  date: string;
  minTemp: number;
  maxTemp: number;
  weatherCode: number;
  maxRainProb: number | null;
}

export interface AggregatedWeather {
  sunByDate: Record<string, Pick<DayForecastSummary, 'sunrise' | 'sunset'>>;
  week: WeekDay[];
  hourlyAfterTomorrow: HourlyPoint[];
  location: CityLocation;
  fetchedAt: string;
  isFallback: boolean;
  current: {
    temp: number;
    apparentTemp: number;
    humidity: number;
    windSpeed: number;
    weatherCode: number;
    isDay: boolean;
    uvIndex: number;
    aqi: number | null;
    pm25: number | null;
  };
  today: DayForecastSummary;
  tomorrow: DayForecastSummary;
  hourlyToday: HourlyPoint[];
  hourlyTomorrow: HourlyPoint[];
  sources: WeatherSourceReading[];
  confidence: number; // 0-100 agreement score across weather models
  tempSpread: number; // max difference across active models (°C)
  rainSpread: number; // max difference across active models (%)
  isTaiwan?: boolean;
  cwaActive?: boolean;
  cwaStation?: CwaStationReading | null;
  alerts?: WeatherAlert[];
}

export interface HolidayInfo {
  date: string; // YYYY-MM-DD
  name: string;
  isRedDay: boolean;
  isMakeupWorkday?: boolean;
  category: 'national' | 'weekend' | 'festival' | 'solar-term' | 'makeup';
  note?: string;
}

export interface ShiftEntry {
  date: string; // YYYY-MM-DD
  code: ShiftCode;
  customLabel?: string;
  startTime?: string;
  endTime?: string;
  note?: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
  allDay?: boolean;
  location?: string;
  source: 'manual' | 'ics-file' | 'ical-url';
  calendarName?: string;
}

export interface CalendarSubscription {
  id: string;
  name: string;
  url: string;
  lastSyncedAt?: string;
  eventCount: number;
  status: 'idle' | 'ok' | 'cors-blocked' | 'error';
  errorMessage?: string;
}

export interface DayWorkStatus {
  date: string;
  isOffWork: boolean;
  isRedDay: boolean;
  isFreeAllDay: boolean; // Off work AND no scheduled events
  reasonTitle: string; // e.g. "週末紅休", "國定假日 · 元旦", "早班 08:30", "排休"
  reasonDetail: string;
  shift?: ShiftEntry;
  holiday?: HolidayInfo | null;
  events: CalendarEvent[];
}

export interface OutfitAdvice {
  headline: string;
  layers: string[];
  detail: string;
  tempSwingNote: string;
  accessoryTips: string[];
}

export interface UmbrellaAdvice {
  needed: 'must' | 'recommended' | 'optional' | 'none';
  label: string;
  detail: string;
  peakRainWindow?: string;
}

export interface OutingAdvice {
  applicable: boolean; // true when today is off-duty & free (or softly shown on free days)
  verdict: 'go-out' | 'indoor-or-morning' | 'stay-home';
  score: number; // 0-100
  headline: string;
  detail: string;
  ideas: string[];
}

export interface MorningBriefing {
  id: string;
  generatedAt: string;
  isNightMode: boolean;
  greeting: string;
  whisperHeaderTitle: string;
  shortTitle: string;
  humanSummary: string;
  tomorrowHolidayHighlight: string | null;
  redDayBannerText: string | null;
  outfit: OutfitAdvice;
  umbrella: UmbrellaAdvice;
  outing: OutingAdvice;
  tomorrowOuting: OutingAdvice;
  dayStatus: DayWorkStatus;
  tomorrowStatus: DayWorkStatus | null;
  tomorrowHoliday: HolidayInfo | null;
  tomorrowIsRedDay: boolean;
  heroCapyMood: CapybaraMood;
}

export interface TopBannerNotification {
  id: string;
  title: string;
  subtitle: string;
  body: string;
  tags: string[];
  timestamp: string;
  accent: 'sky' | 'sun' | 'rain' | 'holiday' | 'cozy';
  mood?: CapybaraMood;
  weatherFx?: 'winter' | 'rain' | 'sun' | 'none';
  alerts?: WeatherAlert[];
  isPreview?: boolean;
}

export interface UserSettings {
  smartShifts?: boolean;
  commuteMinutes?: number;
  prepareMinutes?: number;
  workStart?: string;
  workEnd?: string;
  userName: string;
  mascotName?: string;
  location: CityLocation;
  theme: ThemeMode;
  darkPalette?: DarkPalette;
  weatherEffectsEnabled?: boolean;
  seasonPreview?: SeasonPreview;
  weatherFxPreview?: WeatherFxPreview;
  effectPreview?: EffectPreview;
  desktopPetEnabled?: boolean;
  coldSensitivity: ColdSensitivity;
  workMode: WorkMode;
  /** 每天自動出現在「明日準備清單」的固定自訂項目 */
  defaultPrepItems?: string[];
  morningNotifyEnabled: boolean;
  weekdayNotifyTime: string; // HH:mm
  holidayNotifyTime: string; // HH:mm (sleep in a bit on red days!)
  useHolidayDelayTime: boolean;
  notifyOnOpenMorning: boolean;
  systemNotifyEnabled: boolean;
  sources: {
    cwa?: boolean;
    ecmwf: boolean;
    jma: boolean;
    gfs: boolean;
    bestMatch: boolean;
    cwaApiKey: string;
    cwaProxyUrl?: string;
  };
}
