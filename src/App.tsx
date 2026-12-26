import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BellRing, CalendarDays, MapPin, Moon, SlidersHorizontal, Sun } from 'lucide-react';
import {
  AggregatedWeather,
  CalendarEvent,
  CalendarSubscription,
  DarkPalette,
  ShiftEntry,
  TabId,
  TopBannerNotification,
  UserSettings,
} from './types';
import { DEFAULT_CITY } from './data/cities';
import { formatDateKey, syncOfficialTaiwanCalendar } from './data/taiwanHolidays';
import { fetchAggregatedWeather } from './services/weatherAggregator';
import { resolveDayWorkStatus } from './services/calendarService';
import { briefingToTopBanner, buildMorningBriefing } from './services/adviceEngine';
import { fireSystemNotification } from './services/notificationService';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useMorningScheduler } from './hooks/useMorningScheduler';
import { SkyBackdrop } from './components/SkyBackdrop';
import { TopNotificationBanner } from './components/TopNotificationBanner';
import { TodayView } from './components/TodayView';
import { ScheduleView } from './components/ScheduleView';
import { SettingsView } from './components/SettingsView';
import { MultiSourceModal } from './components/MultiSourceModal';
import { CityPickerModal } from './components/CityPickerModal';
import { CapybaraPet } from './components/CapybaraPet';

const DEFAULT_SETTINGS: UserSettings = {
  userName: '',
  mascotName: '巴拉',
  location: DEFAULT_CITY,
  theme: 'light',
  darkPalette: 'warm-slate',
  weatherEffectsEnabled: true,
  effectPreview: 'auto',
  desktopPetEnabled: true,
  coldSensitivity: 'normal',
  workMode: 'red-day-off',
  morningNotifyEnabled: true,
  weekdayNotifyTime: '07:30',
  holidayNotifyTime: '09:00',
  useHolidayDelayTime: true,
  notifyOnOpenMorning: true,
  systemNotifyEnabled: false,
  sources: {
    ecmwf: true,
    jma: true,
    gfs: true,
    bestMatch: true,
    cwaApiKey: '',
  },
};

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [settings, setSettings] = useLocalStorage<UserSettings>('daystart_settings_v2', DEFAULT_SETTINGS);
  const [shifts, setShifts] = useLocalStorage<Record<string, ShiftEntry>>('daystart_shifts_v1', {});
  const [events, setEvents] = useLocalStorage<CalendarEvent[]>('daystart_events_v1', []);
  const [subscriptions, setSubscriptions] = useLocalStorage<CalendarSubscription[]>(
    'daystart_calendar_subs_v1',
    []
  );

  const [weather, setWeather] = useState<AggregatedWeather | null>(null);
  const [loadingWeather, setLoadingWeather] = useState(true);
  const [banner, setBanner] = useState<TopBannerNotification | null>(null);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [, setHolidayRevision] = useState(0);

  // Sync live official Taiwan holiday calendar for current & next year silently
  useEffect(() => {
    const year = new Date().getFullYear();
    Promise.all([syncOfficialTaiwanCalendar(year), syncOfficialTaiwanCalendar(year + 1)]).then(() => {
      setHolidayRevision((n) => n + 1);
    });
  }, []);

  const loadWeather = useCallback(async () => {
    setLoadingWeather(true);
    try {
      const data = await fetchAggregatedWeather(settings.location, settings.sources);
      setWeather(data);
    } finally {
      setLoadingWeather(false);
    }
  }, [
    settings.location,
    settings.sources.ecmwf,
    settings.sources.jma,
    settings.sources.gfs,
    settings.sources.bestMatch,
    settings.sources.cwaApiKey,
  ]);

  useEffect(() => {
    loadWeather();
    // Periodically refresh multi-source weather every 30 minutes
    const timer = window.setInterval(loadWeather, 30 * 60_000);
    return () => window.clearInterval(timer);
  }, [loadWeather]);

  const todayKey = formatDateKey(new Date());

  const todayStatus = useMemo(
    () => resolveDayWorkStatus(todayKey, settings.workMode, shifts, events),
    [todayKey, settings.workMode, shifts, events]
  );

  const briefing = useMemo(() => {
    if (!weather) return null;
    return buildMorningBriefing(
      weather,
      todayStatus,
      settings.coldSensitivity,
      settings.userName,
      settings.mascotName
    );
  }, [weather, todayStatus, settings.coldSensitivity, settings.userName, settings.mascotName]);

  const emitBanner = useCallback((next: TopBannerNotification) => {
    setBanner(next);
  }, []);

  const { targetTimeToday } = useMorningScheduler({
    settings,
    weather,
    briefing,
    onEmitBanner: emitBanner,
  });

  // Resolve visual glass tone (Auto adapts to real day/night cleanly)
  const resolvedTone: 'light' | 'dark' = useMemo(() => {
    if (settings.theme === 'light') return 'light';
    if (settings.theme === 'dark') return 'dark';
    const hour = new Date().getHours();
    const isDay = weather ? weather.current.isDay : hour >= 6 && hour < 18;
    return isDay ? 'light' : 'dark';
  }, [settings.theme, weather]);

  const activeDarkPalette: DarkPalette = settings.darkPalette ?? 'warm-slate';

  useEffect(() => {
    document.documentElement.setAttribute('data-tone', resolvedTone);
    document.documentElement.setAttribute('data-dark-palette', activeDarkPalette);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    const darkHex: Record<DarkPalette, string> = {
      'warm-slate': '#1b1a18',
      forest: '#0d1714',
      'dusk-plum': '#17131e',
      obsidian: '#0b0b0c',
      midnight: '#0e1624',
    };
    if (metaTheme) {
      metaTheme.setAttribute('content', resolvedTone === 'dark' ? darkHex[activeDarkPalette] : '#fff6db');
    }
  }, [resolvedTone, activeDarkPalette]);

  const handlePreviewLiveBanner = () => {
    if (!weather || !briefing) return;
    const next = briefingToTopBanner(briefing, weather, true, settings.mascotName);
    setBanner(next);
    if (settings.systemNotifyEnabled) {
      fireSystemNotification(next);
    }
  };

  const handleSetShift = (dateKey: string, shift: ShiftEntry | null) => {
    setShifts((prev) => {
      const next = { ...prev };
      if (!shift) delete next[dateKey];
      else next[dateKey] = shift;
      return next;
    });
  };

  const handleAddEvents = (newEvents: CalendarEvent[]) => {
    setEvents((prev) => {
      const byId = new Map(prev.map((e) => [e.id, e]));
      for (const ev of newEvents) {
        byId.set(ev.id, ev);
      }
      return Array.from(byId.values());
    });
  };

  const handleDeleteEvent = (id: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
  };

  const navItems: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: 'today', label: '今日', icon: <Sun size={15} /> },
    { id: 'schedule', label: '班表', icon: <CalendarDays size={15} /> },
    { id: 'settings', label: '設定', icon: <SlidersHorizontal size={15} /> },
  ];

  return (
    <>
      <SkyBackdrop
        weatherCode={weather?.current.weatherCode ?? 1}
        resolvedTone={resolvedTone}
        darkPalette={activeDarkPalette}
        weatherEffectsEnabled={settings.weatherEffectsEnabled ?? true}
        effectPreview={settings.effectPreview ?? 'auto'}
      />

      <TopNotificationBanner notification={banner} onDismiss={() => setBanner(null)} />

      <div className="app-shell">
        {/* ===== Minimalist Top Bar ===== */}
        <header className="app-header">
          <div className="brand-cluster">
            <img src="./capy/icon.png" alt="DayStart 巴拉" className="brand-mark" />
            <button
              type="button"
              className="glass-pill city-trigger"
              onClick={() => setCityPickerOpen(true)}
              title="切換城市"
            >
              <MapPin size={14} style={{ color: 'var(--accent-blue)', flexShrink: 0 }} />
              <span>{settings.location.name}</span>
            </button>
          </div>

          {/* Desktop Centered Apple Glass Segmented Control */}
          <nav className="glass-pill segmented-nav" aria-label="主導覽">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`segmented-nav__btn ${
                  activeTab === item.id ? 'segmented-nav__btn--active' : ''
                }`}
                onClick={() => setActiveTab(item.id)}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="glass-pill icon-pill-btn icon-pill-btn--square"
              onClick={() =>
                setSettings((prev) => ({
                  ...prev,
                  theme: resolvedTone === 'dark' ? 'light' : 'dark',
                }))
              }
              title={resolvedTone === 'dark' ? '切換奶油淺色風格' : '切換暖夜深色風格'}
              aria-label={resolvedTone === 'dark' ? '切換奶油淺色風格' : '切換暖夜深色風格'}
            >
              {resolvedTone === 'dark' ? (
                <Sun size={15} style={{ color: 'var(--accent-amber)' }} />
              ) : (
                <Moon size={15} style={{ color: 'var(--ink-secondary)' }} />
              )}
            </button>
            <button
              type="button"
              className="glass-pill icon-pill-btn"
              onClick={handlePreviewLiveBanner}
              title="立即跳出上方早安通知"
            >
              <BellRing size={14} style={{ color: 'var(--accent-blue)' }} />
              <span>早安通知</span>
            </button>
          </div>
        </header>

        {/* ===== Main View ===== */}
        <main>
          {activeTab === 'today' && (
            <TodayView
              weather={weather}
              briefing={briefing}
              loading={loadingWeather}
              targetNotifyTime={targetTimeToday}
              mascotName={settings.mascotName ?? '巴拉'}
              onRefresh={loadWeather}
              onPreviewBanner={handlePreviewLiveBanner}
              onOpenSources={() => setSourcesOpen(true)}
              onGoSchedule={() => setActiveTab('schedule')}
            />
          )}

          {activeTab === 'schedule' && (
            <ScheduleView
              workMode={settings.workMode}
              onChangeWorkMode={(mode) => setSettings((prev) => ({ ...prev, workMode: mode }))}
              shifts={shifts}
              onSetShift={handleSetShift}
              events={events}
              onAddEvents={handleAddEvents}
              onDeleteEvent={handleDeleteEvent}
              subscriptions={subscriptions}
              onUpdateSubscriptions={setSubscriptions}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              onChange={setSettings}
              onOpenCityPicker={() => setCityPickerOpen(true)}
              onTriggerLiveBanner={handlePreviewLiveBanner}
              onTriggerDemoBanner={(demo) => setBanner(demo)}
            />
          )}
        </main>
      </div>

      {/* ===== Mobile Floating Liquid Glass Bottom Dock ===== */}
      <div className="mobile-dock-wrap">
        <nav className="mobile-dock" aria-label="行動版導覽">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`mobile-dock__btn ${activeTab === item.id ? 'mobile-dock__btn--active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* ===== Glass Modals ===== */}
      <MultiSourceModal
        open={sourcesOpen}
        weather={weather}
        loading={loadingWeather}
        onClose={() => setSourcesOpen(false)}
        onRefresh={loadWeather}
      />

      <CityPickerModal
        open={cityPickerOpen}
        currentCity={settings.location}
        onSelect={(city) => setSettings((prev) => ({ ...prev, location: city }))}
        onClose={() => setCityPickerOpen(false)}
      />

      {/* ===== Roaming & Draggable Shimeji Desktop Capybara Pet ===== */}
      <CapybaraPet
        enabled={settings.desktopPetEnabled ?? true}
        mascotName={settings.mascotName ?? '巴拉'}
        weather={weather}
        isOffWork={todayStatus.isOffWork}
        hasTomorrowFestival={Boolean(
          briefing?.tomorrowHoliday && briefing.tomorrowHoliday.category !== 'weekend'
        )}
      />
    </>
  );
};

export default App;
