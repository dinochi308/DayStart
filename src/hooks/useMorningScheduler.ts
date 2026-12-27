import { useEffect, useRef, useState } from 'react';
import { AggregatedWeather, DayWorkStatus, MorningBriefing, SeasonKey, WeatherFxPreview, TopBannerNotification, UserSettings } from '../types';
import { clock, pointAt, workPlan } from '../services/dayPlan';
import { briefingToTopBanner } from '../services/adviceEngine';
import { fireSystemNotification } from '../services/notificationService';
import { formatDateKey } from '../data/taiwanHolidays';

const LAST_NOTIFIED_DATE_KEY = 'daystart_last_auto_notified_date';

// Recompute dates, greetings and reminders at the minute boundary, also after phone sleep.
export function useLocalClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer: number;
    const tick = () => {
      window.clearTimeout(timer);
      setNow(new Date());
      timer = window.setTimeout(tick, 60_000 - Date.now() % 60_000);
    };
    tick();
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('pageshow', tick);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('pageshow', tick);
    };
  }, []);
  return now;
}

export function notificationTime(settings: UserSettings, off: boolean) {
  const delayed = off && settings.useHolidayDelayTime;
  const time = delayed ? settings.holidayNotifyTime : settings.weekdayNotifyTime;
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : delayed ? '09:00' : '07:30';
}

export function isReminderDue(now: Date, target: string, catchUp: boolean) {
  const [hours, minutes] = target.split(':').map(Number);
  const hour = now.getHours();
  const late = (hour - hours) * 60 + now.getMinutes() - minutes;
  return late >= 0 && (late <= 15 || (catchUp && hour >= 5 && hour < 12 && hours >= 5));
}

export function isShiftDue(now: Date, shift: NonNullable<ReturnType<typeof workPlan>>) {
  const late = now.getTime() - shift.remind.getTime();
  return late >= 0 && late < 16 * 60000 && +now < +shift.begin + 60000;
}

interface UseMorningSchedulerProps {
  settings: UserSettings;
  now: Date;
  today: DayWorkStatus;
  tomorrow: DayWorkStatus;
  ready: boolean;
  weather: AggregatedWeather | null;
  briefing: MorningBriefing | null;
  activeWeatherFxPreview: WeatherFxPreview;
  activeSeason: SeasonKey;
  onEmitBanner: (banner: TopBannerNotification) => void;
}

export function useMorningScheduler({
  settings, now, today, tomorrow, ready, weather, briefing, activeWeatherFxPreview, activeSeason, onEmitBanner,
}: UseMorningSchedulerProps) {
  const sent = useRef(new Set<string>());
  const scheduled = notificationTime(settings, today.isOffWork);
  const plan = settings.smartShifts ? workPlan(today, settings) : null;
  const next = settings.smartShifts ? workPlan(tomorrow, settings) : null;
  const target = plan ? clock(plan.remind) : scheduled;

  useEffect(() => {
    if (!ready || !settings.morningNotifyEnabled || (document.hidden && !settings.systemNotifyEnabled)) return;
    const deliver = (key: string, date: string, banner: TopBannerNotification) => {
      if (sent.current.has(key + date)) return;
      try {
        if (window.localStorage.getItem(key) === date) return;
        window.localStorage.setItem(key, date);
      } catch { /* Still deduplicate in memory when storage is unavailable. */ }
      sent.current.add(key + date);
      onEmitBanner(banner);
      if (settings.systemNotifyEnabled) void fireSystemNotification(banner);
    };

    const buildBanner = () => weather && briefing
      ? briefingToTopBanner(briefing, weather, false, settings.mascotName, activeWeatherFxPreview, activeSeason)
      : null;

    for (const shift of [plan, next]) {
      if (!shift || !isShiftDue(now, shift)) continue;
      const leg = shift.remote ? '居家辦公' : clock(shift.leave) + ' 出門';
      const points = weather && !shift.remote ? [pointAt(weather, shift.leave), pointAt(weather, shift.finish)] : [];
      const rain = points.some(p => p && p.precipProb > 40);
      deliver('daystart_last_shift_notice', shift.date, {
        id: 'shift-' + shift.date, timestamp: clock(now), subtitle: '上班提醒 · ' + clock(now),
        title: (shift.date === today.date ? '今天' : '明天') + ' · ' + shift.label + ' ' + clock(shift.begin),
        body: leg + (points[0] ? '，出發時約 ' + Math.round(points[0].temp) + '°C' : '') +
          (rain ? '，通勤有雨，記得帶傘。' : '，記得預留準備時間。'),
        tags: [leg, '下班 ' + clock(shift.finish)], accent: rain ? 'rain' : 'sky', mood: 'commute',
        weatherFx: buildBanner()?.weatherFx,
      });
    }
    if (plan || !weather || weather.isFallback || !briefing || briefing.dayStatus.date !== formatDateKey(now)) return;
    if (!isReminderDue(now, scheduled, settings.notifyOnOpenMorning && !document.hidden)) return;
    const banner = buildBanner();
    if (banner) deliver(LAST_NOTIFIED_DATE_KEY, today.date, banner);
  }, [now, today, ready, plan, next, weather, briefing, settings, scheduled, activeWeatherFxPreview, activeSeason, onEmitBanner]);

  const prefix = plan && formatDateKey(plan.remind) !== today.date ? '昨晚 ' : '';
  return { targetTimeToday: settings.morningNotifyEnabled ? prefix + target : null };
}
