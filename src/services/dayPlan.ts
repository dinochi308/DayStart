import type { AggregatedWeather, DayWorkStatus, UserSettings } from '../types';
import { addDays, formatDateKey } from '../data/taiwanHolidays';
import { SHIFT_PRESETS } from './calendarService';

const pad = (n: number) => String(n).padStart(2, '0');
export const clock = (d: Date) => pad(d.getHours()) + ':' + pad(d.getMinutes());
const at = (day: string, time: string) => new Date(day + 'T' + time + ':00');
const minus = (date: Date, minutes: number) => new Date(date.getTime() - minutes * 60000);

// Forecast timestamps and solar times share the city's local wall clock.
export function isNightAt(weather: AggregatedWeather, stamp: string, current = false) {
  const sun = weather.sunByDate[stamp.slice(0, 10)];
  const time = stamp.slice(11, 16);
  const rise = sun?.sunrise?.slice(11, 16);
  const set = sun?.sunset?.slice(11, 16);
  if (rise && time < rise || set && time >= set) return true;
  if (rise && set) return false;
  if (current) return !weather.current.isDay;
  return time < (rise || '06:00') || time >= (set || '18:00');
}

export function workPlan(status: DayWorkStatus, settings: UserSettings) {
  const { date, shift } = status;
  if (status.isOffWork || (!shift && settings.workMode === 'shift')) return null;
  const preset = shift && SHIFT_PRESETS[shift.code];
  const start = shift?.startTime || preset?.defaultStart || settings.workStart || '09:00';
  const end = shift?.endTime || preset?.defaultEnd || settings.workEnd || '18:00';
  const begin = at(date, start);
  const finish = at(end < start ? addDays(date, 1) : date, end);
  const remote = shift?.code === 'remote';
  const leave = minus(begin, remote ? 0 : settings.commuteMinutes ?? 30);
  const remind = minus(leave, settings.prepareMinutes ?? 60);
  return { date, begin, finish, leave, remind, remote, label: shift?.customLabel || preset?.label || '上班日' };
}

export function pointAt(weather: AggregatedWeather, date: Date) {
  const stamp = formatDateKey(date) + 'T' + pad(date.getHours()) + ':00';
  return [weather.hourlyToday, weather.hourlyTomorrow, weather.hourlyAfterTomorrow]
    .find(series => series?.[0]?.time.slice(0, 10) === stamp.slice(0, 10))
    ?.find(p => p.time === stamp);
}

export function nextHours(weather: AggregatedWeather, now: Date) {
  return Array.from({ length: 24 }, (_, i) => pointAt(weather, minus(now, -60 * i)));
}

export function preparation(status: DayWorkStatus, settings: UserSettings, weather: AggregatedWeather | null) {
  const plan = workPlan(status, settings);
  const items: { id: string; text: string }[] = [];
  if (plan) {
    items.push({ id: 'alarm-' + clock(plan.remind), text: '設定鬧鐘 · ' +
      (formatDateKey(plan.remind) === status.date ? '' : '今晚 ') + clock(plan.remind) });
    items.push({ id: plan.remote ? 'remote' : 'bag', text: plan.remote ? '確認電腦和視訊設備' : '帶好識別證、鑰匙和交通卡' });
  } else if (!status.shift && settings.workMode === 'shift') {
    items.push({ id: 'shift', text: '確認明天的班別' });
  }
  if (weather) {
    const day = weather.tomorrow;
    const travel = plan && !plan.remote ? [plan.leave, plan.finish].map(d => pointAt(weather, d)) : [];
    if (day.maxRainProb >= 15 || travel.some(p => p && p.precipProb > 40))
      items.push({ id: 'rain', text: '把折傘放進包包' });
    if (day.minTemp <= (settings.coldSensitivity === 'cold' ? 23 : 20) || day.maxTemp - day.minTemp >= 7)
      items.push({ id: 'coat', text: '備好早晚穿的外套' });
    if (day.maxUvIndex >= 6) items.push({ id: 'uv', text: '準備防曬用品' });
  }
  for (const event of status.events)
    items.push({ id: 'event-' + event.id, text: [event.startTime, event.title, event.location].filter(Boolean).join(' · ') });
  items.push({ id: 'charge', text: '手機充電，裝好水壺' });
  return items;
}
