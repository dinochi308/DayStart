import { useEffect, useRef, useState } from 'react';
import { AggregatedWeather, MorningBriefing, TopBannerNotification, UserSettings } from '../types';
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

interface UseMorningSchedulerProps {
  settings: UserSettings;
  now: Date;
  off: boolean;
  weather: AggregatedWeather | null;
  briefing: MorningBriefing | null;
  onEmitBanner: (banner: TopBannerNotification) => void;
}

export function useMorningScheduler({
  settings, now, off, weather, briefing, onEmitBanner,
}: UseMorningSchedulerProps) {
  const sent = useRef('');
  const targetTimeToday = notificationTime(settings, off);

  useEffect(() => {
    if (!settings.morningNotifyEnabled || !weather || weather.isFallback || !briefing) return;
    const day = formatDateKey(now);
    if (sent.current === day || briefing.dayStatus.date !== day) return;
    if (!isReminderDue(now, targetTimeToday, settings.notifyOnOpenMorning && !document.hidden)) return;
    if (document.hidden && !settings.systemNotifyEnabled) return;
    try {
      if (window.localStorage.getItem(LAST_NOTIFIED_DATE_KEY) === day) return;
      window.localStorage.setItem(LAST_NOTIFIED_DATE_KEY, day);
    } catch {
      // In private browsing, still deliver at most once per open tab and day.
    }
    sent.current = day;
    const banner = briefingToTopBanner(briefing, weather, false, settings.mascotName,
      settings.weatherFxPreview, settings.seasonPreview === 'auto' ? undefined : settings.seasonPreview);
    onEmitBanner(banner);
    if (settings.systemNotifyEnabled) void fireSystemNotification(banner);
  }, [now, weather, briefing, settings, targetTimeToday, onEmitBanner]);

  return { targetTimeToday: settings.morningNotifyEnabled ? targetTimeToday : null };
}
