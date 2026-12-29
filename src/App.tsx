import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BellRing, CalendarDays, Download, MapPin, Moon, SlidersHorizontal, Sun } from 'lucide-react';
import {
  CalendarEvent,
  CalendarSubscription,
  DarkPalette,
  SeasonKey,
  ShiftEntry,
  TabId,
  TopBannerNotification,
  UserSettings,
  WeatherFxPreview,
} from './types';
import { DEFAULT_CITY } from './data/cities';
import { addDays, formatDateKey, syncOfficialTaiwanCalendar } from './data/taiwanHolidays';
import { useWeather } from './hooks/useWeather';
import { resolveDayWorkStatus } from './services/calendarService';
import { briefingToTopBanner, buildMorningBriefing } from './services/adviceEngine';
import { fireSystemNotification } from './services/notificationService';
import { useLocalStorage } from './hooks/useLocalStorage';
import { usePwaInstall } from './hooks/usePwaInstall';
import { useLocalClock, useMorningScheduler } from './hooks/useMorningScheduler';
import { SkyBackdrop } from './components/SkyBackdrop';
import { getCurrentSeason } from './components/WeatherEffects';
import { TopNotificationBanner } from './components/TopNotificationBanner';
import { TodayView } from './components/TodayView';
import { ScheduleView } from './components/ScheduleView';
import { SettingsView } from './components/SettingsView';
import { MultiSourceModal } from './components/MultiSourceModal';
import { CityPickerModal } from './components/CityPickerModal';
import { InstallGuideModal } from './components/InstallGuideModal';
import { CapybaraPet } from './components/CapybaraPet';
import { AppPreloader } from './components/AppPreloader';

const DEFAULT_SETTINGS: UserSettings = {
  userName: '',
  mascotName: '巴拉',
  location: DEFAULT_CITY,
  theme: 'light',
  darkPalette: 'warm-slate',
  weatherEffectsEnabled: true,
  seasonPreview: 'auto',
  weatherFxPreview: 'auto',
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
    cwa: true,
    ecmwf: true,
    jma: true,
    gfs: true,
    bestMatch: true,
    cwaApiKey: '',
    cwaProxyUrl: '',
  },
};

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('today');
  useEffect(() => {
    document.querySelector('.app-shell')?.scrollTo({ top: 0, behavior: 'instant' });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeTab]);
  const [settings, setSettings] = useLocalStorage<UserSettings>('daystart_settings_v2', DEFAULT_SETTINGS);
  const [shifts, setShifts] = useLocalStorage<Record<string, ShiftEntry>>('daystart_shifts_v1', {});
  const [events, setEvents] = useLocalStorage<CalendarEvent[]>('daystart_events_v1', []);
  const [subscriptions, setSubscriptions] = useLocalStorage<CalendarSubscription[]>(
    'daystart_calendar_subs_v1',
    []
  );

  const now = useLocalClock();
  const todayKey = formatDateKey(now);
  const year = now.getFullYear();
  const { weather: snapshot, partial, loading: loadingWeather, refresh: loadWeather } =
    useWeather(settings, todayKey, now);
  const weather = snapshot?.isFallback ? null : snapshot;
  const [banner, setBanner] = useState<TopBannerNotification | null>(null);
  const [preloaderDone, setPreloaderDone] = useState(false);
  const handlePreloaderDone = useCallback(() => setPreloaderDone(true), []);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const pwaInstall = usePwaInstall();
  const [calendarYear, setCalendarYear] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    Promise.all([syncOfficialTaiwanCalendar(year), syncOfficialTaiwanCalendar(year + 1)]).then(() => {
      if (active) setCalendarYear(year);
    });
    return () => { active = false; };
  }, [year]);

  useEffect(() => {
    setBanner(null);
    setSourcesOpen(false);
  }, [settings.location, todayKey]);

  const tomorrowKey = addDays(todayKey, 1);

  // Read the live holiday cache again after sync, including overrides on the selected date.
  const todayStatus = resolveDayWorkStatus(todayKey, settings.workMode, shifts, events);
  const tomorrowStatus = resolveDayWorkStatus(tomorrowKey, settings.workMode, shifts, events);
  const yesterdayStatus = resolveDayWorkStatus(addDays(todayKey, -1), settings.workMode, shifts, events);

  const briefing = weather
    ? buildMorningBriefing(weather, todayStatus, settings.coldSensitivity, settings.userName,
        settings.mascotName, tomorrowStatus, now)
    : null;

  // Pause CSS animations automatically when tab/PWA goes to background
  useEffect(() => {
    const syncVisibility = () => {
      document.documentElement.setAttribute('data-page-hidden', document.hidden ? 'true' : 'false');
    };
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => document.removeEventListener('visibilitychange', syncVisibility);
  }, []);

  const emitBanner = useCallback((next: TopBannerNotification) => {
    setBanner(next);
  }, []);

  // Resolve visual glass tone (Auto adapts to real day/night cleanly)
  const resolvedTone: 'light' | 'dark' = useMemo(() => {
    if (settings.theme === 'light') return 'light';
    if (settings.theme === 'dark') return 'dark';
    const hour = now.getHours();
    const isDay = weather ? weather.current.isDay : hour >= 6 && hour < 18;
    return isDay ? 'light' : 'dark';
  }, [settings.theme, weather, now]);

  const activePalette: DarkPalette = settings.darkPalette ?? 'warm-slate';

  const activeSeason: SeasonKey = useMemo(() => {
    const sp = settings.seasonPreview;
    if (sp && sp !== 'auto') return sp;
    // Graceful backward compatibility with saved legacy effectPreview
    const legacy = settings.effectPreview;
    if (
      !sp &&
      (legacy === 'spring' || legacy === 'summer' || legacy === 'autumn' || legacy === 'winter')
    ) {
      return legacy;
    }
    const code = weather?.current.weatherCode ?? 1;
    const isSnowCode = (code >= 71 && code <= 77) || code === 85 || code === 86;
    if (isSnowCode) return 'winter';
    return getCurrentSeason();
  }, [settings.seasonPreview, settings.effectPreview, weather]);

  const activeWeatherFxPreview: WeatherFxPreview = useMemo(() => {
    if (settings.weatherFxPreview) return settings.weatherFxPreview;
    if (settings.effectPreview === 'light-rain') return 'rain';
    if (settings.effectPreview === 'heavy-storm') return 'storm';
    return 'auto';
  }, [settings.weatherFxPreview, settings.effectPreview]);

  const { targetTimeToday } = useMorningScheduler({
    settings, now, today: todayStatus, tomorrow: tomorrowStatus,
    ready: calendarYear === year,
    weather: calendarYear === year && !loadingWeather ? weather : null,
    briefing, activeWeatherFxPreview, activeSeason,
    onEmitBanner: emitBanner,
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-tone', resolvedTone);
    document.documentElement.setAttribute('data-palette', activePalette);
    document.documentElement.setAttribute('data-season', activeSeason);
    document.documentElement.setAttribute('data-season-snow', activeSeason === 'winter' ? 'true' : 'false');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    const lightHex: Record<DarkPalette, string> = {
      'warm-slate': '#fdf8ee',
      forest: '#f1f5f0',
      'dusk-plum': '#fcf2f0',
      midnight: '#f0f5fa',
      obsidian: '#f4f3f1',
    };
    const darkHex: Record<DarkPalette, string> = {
      'warm-slate': '#141210',
      forest: '#101512',
      'dusk-plum': '#151116',
      midnight: '#0f131a',
      obsidian: '#0a0a0a',
    };
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        resolvedTone === 'dark' ? darkHex[activePalette] : lightHex[activePalette]
      );
    }
  }, [resolvedTone, activePalette, activeSeason]);

  const handlePreviewLiveBanner = () => {
    if (!weather || !briefing) {
      setBanner({
        id: String(Date.now()), title: todayStatus.reasonTitle, subtitle: '班表提醒',
        body: loadingWeather ? '正在更新天氣，請稍候。' : '暫時無法取得完整預報，請稍後再試。',
        timestamp: now.toTimeString().slice(0, 5), tags: [], mood: 'thermo', accent: 'cozy', isPreview: true,
      });
      return;
    }
    const next = briefingToTopBanner(
      briefing,
      weather,
      true,
      settings.mascotName,
      activeWeatherFxPreview,
      activeSeason
    );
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
      {/* ===== Startup Preloader: glassy warm-orange progress bar while capybara poses decode ===== */}
      {!preloaderDone && <AppPreloader onDone={handlePreloaderDone} />}

      <SkyBackdrop
        weatherCode={weather?.current.weatherCode ?? 1}
        resolvedTone={resolvedTone}
        night={now.getHours() >= 21 || now.getHours() < 5 || (settings.theme === 'auto' && resolvedTone === 'dark')}
        palette={activePalette}
        activeSeason={activeSeason}
        weatherEffectsEnabled={settings.weatherEffectsEnabled ?? true}
        weatherFxPreview={activeWeatherFxPreview}
      />

      <TopNotificationBanner
        notification={banner}
        activeSeason={activeSeason}
        resolvedTone={resolvedTone}
        onDismiss={() => setBanner(null)}
      />

      <div className={(settings.desktopPetEnabled ?? true) ? 'app-shell has-pet' : 'app-shell'}>
        {/* ===== Minimalist Top Bar ===== */}
        <header className="app-header">
          <div className="brand-cluster">
            <img src="./capy/icon.webp" alt="DayStart 巴拉" className="brand-mark" />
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
            {!pwaInstall.isInstalled && (
              <button
                type="button"
                className="glass-pill icon-pill-btn install-header-btn"
                onClick={pwaInstall.triggerInstall}
                title="加到主畫面（像 App 一樣開啟）"
                aria-label="加到主畫面"
              >
                <Download size={14} style={{ color: 'var(--accent-blue)' }} />
                <span className="install-header-btn__label">加到主畫面</span>
              </button>
            )}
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
              title="預覽目前提醒"
              aria-label="預覽目前提醒"
            >
              <BellRing size={14} style={{ color: 'var(--accent-blue)' }} />
              <span>{briefing?.isNightMode ? '明日預告' : '今日提醒'}</span>
            </button>
          </div>
        </header>

        {/* ===== Main View ===== */}
        <main>
          {activeTab === 'today' && (
            <TodayView
              weather={snapshot}
              partial={partial}
              dayStatus={todayStatus}
              planProps={{ now, settings, yesterday: yesterdayStatus, today: todayStatus, tomorrow: tomorrowStatus, weather }}
              briefing={briefing}
              loading={loadingWeather}
              targetNotifyTime={targetTimeToday}
              mascotName={settings.mascotName ?? '巴拉'}
              activeSeason={activeSeason}
              resolvedTone={resolvedTone}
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
              weekdayNotifyTime={settings.weekdayNotifyTime}
              holidayNotifyTime={settings.holidayNotifyTime}
              useHolidayDelayTime={settings.useHolidayDelayTime}
              mascotName={settings.mascotName}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              resolvedTone={resolvedTone}
              onChange={setSettings}
              onOpenCityPicker={() => setCityPickerOpen(true)}
              onTriggerLiveBanner={handlePreviewLiveBanner}
              onTriggerDemoBanner={(demo) => setBanner(demo)}
              pwaInstalled={pwaInstall.isInstalled}
              canOneTapInstall={pwaInstall.canOneTapInstall}
              onInstallApp={pwaInstall.triggerInstall}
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

      <InstallGuideModal
        open={pwaInstall.guideOpen}
        platform={pwaInstall.platform}
        browser={pwaInstall.browser}
        onClose={pwaInstall.closeGuide}
      />

      {/* ===== Roaming & Draggable Shimeji Desktop Capybara Pet ===== */}
      <CapybaraPet
        enabled={(settings.desktopPetEnabled ?? true) && !cityPickerOpen && !sourcesOpen && !pwaInstall.guideOpen}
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
