import { useEffect, useRef } from 'react';
import { AggregatedWeather, MorningBriefing, TopBannerNotification, UserSettings } from '../types';
import { briefingToTopBanner } from '../services/adviceEngine';
import { fireSystemNotification } from '../services/notificationService';
import { formatDateKey } from '../data/taiwanHolidays';

const LAST_NOTIFIED_DATE_KEY = 'daystart_last_auto_notified_date';

interface UseMorningSchedulerProps {
  settings: UserSettings;
  weather: AggregatedWeather | null;
  briefing: MorningBriefing | null;
  onEmitBanner: (banner: TopBannerNotification) => void;
}

/**
 * Handles both:
 * 1. Scheduled exact morning trigger (respecting weekday time vs red-day sleep-in time)
 * 2. Smart first-open morning delivery so opening the app in the morning immediately pops the top glass banner
 */
export function useMorningScheduler({
  settings,
  weather,
  briefing,
  onEmitBanner,
}: UseMorningSchedulerProps): { targetTimeToday: string } {
  const hasCheckedOpenRef = useRef(false);

  const isOffDay = briefing?.dayStatus.isOffWork ?? false;
  const targetTimeToday =
    isOffDay && settings.useHolidayDelayTime
      ? settings.holidayNotifyTime
      : settings.weekdayNotifyTime;

  // 1. Trigger once on first visit of the day (or when morning notification hasn't fired today yet)
  useEffect(() => {
    if (!weather || !briefing || !settings.morningNotifyEnabled || hasCheckedOpenRef.current) return;
    hasCheckedOpenRef.current = true;

    const todayKey = formatDateKey(new Date());
    const lastNotified = window.localStorage.getItem(LAST_NOTIFIED_DATE_KEY);

    if (settings.notifyOnOpenMorning && lastNotified !== todayKey) {
      const timer = window.setTimeout(() => {
        const banner = briefingToTopBanner(briefing, weather, false, settings.mascotName);
        onEmitBanner(banner);
        if (settings.systemNotifyEnabled) {
          fireSystemNotification(banner);
        }
        window.localStorage.setItem(LAST_NOTIFIED_DATE_KEY, todayKey);
      }, 650);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [weather, briefing, settings.morningNotifyEnabled, settings.notifyOnOpenMorning, settings.systemNotifyEnabled, settings.mascotName, onEmitBanner]);

  // 2. Live 20-second clock check for the scheduled morning time
  useEffect(() => {
    if (!settings.morningNotifyEnabled || !weather || !briefing) return;

    const checkSchedule = () => {
      const now = new Date();
      const todayKey = formatDateKey(now);
      const lastNotified = window.localStorage.getItem(LAST_NOTIFIED_DATE_KEY);
      if (lastNotified === todayKey) return;

      const [targetH, targetM] = targetTimeToday.split(':').map(Number);
      const nowMinutes = now.getHours() * 60 + now.getMinutes();
      const targetMinutes = (targetH || 7) * 60 + (targetM || 30);

      // Fire if we're within the scheduled minute window (or just passed it within 15 min)
      if (nowMinutes >= targetMinutes && nowMinutes <= targetMinutes + 15) {
        const banner = briefingToTopBanner(briefing, weather, false, settings.mascotName);
        onEmitBanner(banner);
        if (settings.systemNotifyEnabled) {
          fireSystemNotification(banner);
        }
        window.localStorage.setItem(LAST_NOTIFIED_DATE_KEY, todayKey);
      }
    };

    const interval = window.setInterval(checkSchedule, 20_000);
    return () => window.clearInterval(interval);
  }, [settings.morningNotifyEnabled, settings.systemNotifyEnabled, settings.mascotName, targetTimeToday, weather, briefing, onEmitBanner]);

  return { targetTimeToday };
}
