import React, { useState } from 'react';
import {
  BellRing,
  CalendarHeart,
  ChevronRight,
  Compass,
  Droplets,
  Home,
  Layers,
  RefreshCw,
  Shirt,
  Sparkles,
  Umbrella,
  Wind,
} from 'lucide-react';
import { AggregatedWeather, CapybaraMood, EffectPreview, MorningBriefing } from '../types';
import { weatherCodeToZh } from '../services/weatherAggregator';
import { getUpcomingNotableHolidays } from '../data/taiwanHolidays';
import { HourlyChart, renderWeatherIcon } from './HourlyChart';
import {
  CapyAction,
  CapybaraMascot,
  getCapybaraMoodMeta,
  resolveCapybaraMood,
} from './CapybaraMascot';

interface TodayViewProps {
  weather: AggregatedWeather | null;
  briefing: MorningBriefing | null;
  loading: boolean;
  targetNotifyTime: string;
  mascotName: string;
  effectPreview: EffectPreview;
  onRefresh: () => void;
  onPreviewBanner: () => void;
  onOpenSources: () => void;
  onGoSchedule: () => void;
}

const WEEKDAYS_ZH = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];

const PLAY_MOODS: CapybaraMood[] = [
  'sunny',
  'holiday-outing',
  'rainy',
  'storm',
  'cold',
  'cozy-home',
  'hot',
  'eating',
  'sleepy',
];

export const TodayView: React.FC<TodayViewProps> = ({
  weather,
  briefing,
  loading,
  targetNotifyTime,
  mascotName,
  effectPreview,
  onRefresh,
  onPreviewBanner,
  onOpenSources,
  onGoSchedule,
}) => {
  const [petCount, setPetCount] = useState(0);
  const [feedCount, setFeedCount] = useState(0);
  const [petBubble, setPetBubble] = useState<string | null>(null);
  const [capyAction, setCapyAction] = useState<CapyAction>('idle');
  const [actionNonce, setActionNonce] = useState(0);
  const [manualMoodIdx, setManualMoodIdx] = useState<number | null>(null);
  const mName = mascotName.trim() || '巴拉';

  if (!weather || !briefing) {
    return (
      <div className="glass-panel glass-card" style={{ padding: 36, alignItems: 'center', textAlign: 'center' }}>
        <CapybaraMascot mood="sunny" size={124} />
        <p className="card-body" style={{ marginTop: 6 }}>{mName} 正在幫你比對多方氣象與今日行事曆…</p>
      </div>
    );
  }

  const baseMood = resolveCapybaraMood(weather, briefing);
  const autoMood: CapybaraMood =
    effectPreview === 'heavy-storm'
      ? 'storm'
      : effectPreview === 'light-rain'
        ? 'rainy'
        : effectPreview === 'winter'
          ? 'cold'
          : effectPreview === 'summer'
            ? 'hot'
            : effectPreview === 'spring'
              ? 'holiday-outing'
              : baseMood;
  const capyMood: CapybaraMood = manualMoodIdx !== null ? PLAY_MOODS[manualMoodIdx] : autoMood;
  const moodMeta = getCapybaraMoodMeta(capyMood, mName);

  const handlePetCapy = () => {
    const line = moodMeta.petLines[petCount % moodMeta.petLines.length];
    setPetCount((n) => n + 1);
    setCapyAction('happy');
    setActionNonce((n) => n + 1);
    setPetBubble(line);
  };

  const handleFeedOrange = () => {
    const line = moodMeta.feedLines[feedCount % moodMeta.feedLines.length];
    setFeedCount((n) => n + 1);
    setCapyAction('eating');
    setActionNonce((n) => n + 1);
    setPetBubble(line);
  };

  const handleStretchYawn = () => {
    setCapyAction('yawning');
    setActionNonce((n) => n + 1);
    setPetBubble(`啊～～張大嘴巴伸個大懶腰，全身都鬆開了 🍊✨`);
  };

  const handleWaveHello = () => {
    setCapyAction('wave');
    setActionNonce((n) => n + 1);
    setPetBubble(`嗨嗨～${mName}舉起小爪子跟你揮手手喔！今天也要順順利利 🐾`);
  };

  const handleCheckPhone = () => {
    setCapyAction('phone');
    setActionNonce((n) => n + 1);
    setPetBubble(`靠在抱枕上幫你滑一下今天的天氣跟行事曆～ 📱✨`);
  };

  const handleCycleOutfit = () => {
    const nextIdx = manualMoodIdx === null ? (PLAY_MOODS.indexOf(autoMood) + 1) % PLAY_MOODS.length : manualMoodIdx + 1;
    if (nextIdx >= PLAY_MOODS.length) {
      setManualMoodIdx(null);
      setPetBubble(`換回今天天氣的專屬姿勢囉！`);
    } else {
      setManualMoodIdx(nextIdx);
      const nextMeta = getCapybaraMoodMeta(PLAY_MOODS[nextIdx], mName);
      setPetBubble(`登愣～${nextMeta.badge}`);
    }
    setCapyAction('happy');
    setActionNonce((n) => n + 1);
  };

  const now = new Date();
  const dateLabel = `${now.getMonth() + 1} 月 ${now.getDate()} 日 ${WEEKDAYS_ZH[now.getDay()]}`;
  const currentDesc = weatherCodeToZh(weather.current.weatherCode).label;
  const tomorrowDesc = weatherCodeToZh(weather.tomorrow.weatherCode).label;
  const okSources = weather.sources.filter((s) => s.status === 'ok').length;
  const upcoming = getUpcomingNotableHolidays(weather.today.date, 14).slice(0, 3);

  const umbrellaTone =
    briefing.umbrella.needed === 'must'
      ? 'var(--accent-blue)'
      : briefing.umbrella.needed === 'recommended'
        ? 'var(--accent-amber)'
        : 'var(--accent-green)';

  const outingColor =
    briefing.outing.verdict === 'go-out'
      ? 'var(--accent-green)'
      : briefing.outing.verdict === 'stay-home'
        ? 'var(--accent-blue)'
        : 'var(--accent-amber)';

  return (
    <div className="today-stack">
      {/* ===== Hero Atmospheric Summary ===== */}
      <section className="hero-section">
        <div className="hero-date-line">
          <span>{dateLabel}</span>
          {briefing.dayStatus.isOffWork ? (
            <span className="status-chip status-chip--red">
              <Sparkles size={12} />
              {briefing.dayStatus.reasonTitle}
            </span>
          ) : (
            <span className="status-chip status-chip--work">{briefing.dayStatus.reasonTitle}</span>
          )}
          {briefing.dayStatus.events.length > 0 && (
            <button
              type="button"
              onClick={onGoSchedule}
              className="status-chip status-chip--green"
              style={{ cursor: 'pointer' }}
            >
              今日 {briefing.dayStatus.events.length} 個行程
              <ChevronRight size={12} />
            </button>
          )}
        </div>

        <div className="hero-top">
          <div className="hero-temp-row">
            <span className="hero-temp tabular">{Math.round(weather.current.temp)}°</span>
            <div className="hero-condition-col">
              <div className="hero-condition" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {renderWeatherIcon(weather.current.weatherCode, 22)}
                <span>{currentDesc}</span>
              </div>
              <div className="hero-hilo tabular">
                <span>高 {weather.today.maxTemp}°</span>
                <span>低 {weather.today.minTemp}°</span>
                <span>體感 {Math.round(weather.current.apparentTemp)}°</span>
              </div>
            </div>
          </div>

          <div className="hero-meta-right">
            <button type="button" className="source-trust-btn" onClick={onOpenSources}>
              <span className={`trust-dot ${weather.isFallback ? 'trust-dot--warn' : ''}`} />
              <Layers size={13} />
              <span className="tabular">
                {weather.isFallback
                  ? '離線預估模式'
                  : `${okSources} 氣象源融合 · 一致度 ${weather.confidence}%`}
              </span>
            </button>
            <button
              type="button"
              className="source-trust-btn"
              onClick={onRefresh}
              aria-label="重新整理氣象資料"
              title="重新整理多方氣象"
            >
              <RefreshCw size={13} className={loading ? 'spin' : ''} />
            </button>
          </div>
        </div>
      </section>

      {/* ===== Capybara Soul Companion & Humanized Morning Whisper ===== */}
      <section className="glass-panel whisper-panel" aria-label="水豚小精靈晨間問候">
        <div className="whisper-header">
          <div className="whisper-greeting">
            <span>{briefing.greeting}，{mName}來報到囉 🍊</span>
          </div>
          <span className="whisper-time-hint tabular">每日 {targetNotifyTime} 上方通知</span>
        </div>

        <div className="capy-whisper-layout">
          <div className="capy-stage">
            <div className="capy-podium">
              <CapybaraMascot
                mood={capyMood}
                size={142}
                interactive
                autonomous
                action={capyAction}
                actionNonce={actionNonce}
                onPet={handlePetCapy}
              />
            </div>
            <div className="capy-actions-row">
              <button type="button" className="capy-mini-btn" onClick={handlePetCapy}>
                摸摸頭
              </button>
              <button type="button" className="capy-mini-btn" onClick={handleWaveHello}>
                揮手手 🐾
              </button>
              <button type="button" className="capy-mini-btn" onClick={handleFeedOrange}>
                餵菜菜 🥬
              </button>
              <button type="button" className="capy-mini-btn" onClick={handleStretchYawn}>
                伸懶腰
              </button>
              <button type="button" className="capy-mini-btn" onClick={handleCheckPhone}>
                滑手機 📱
              </button>
              <button type="button" className="capy-mini-btn" onClick={handleCycleOutfit}>
                換姿勢
              </button>
            </div>
          </div>

          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <span className="capy-mood-pill">{moodMeta.badge}</span>
            </div>

            {petBubble && (
              <div className="capy-pet-bubble" role="status">
                「{petBubble}」
              </div>
            )}

            <p className="whisper-text">{briefing.humanSummary}</p>
          </div>
        </div>

        <div className="whisper-footer">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <span className="layer-pill">降雨最高 {weather.today.maxRainProb}%</span>
            <span className="layer-pill">
              日夜溫差 {weather.today.maxTemp - weather.today.minTemp}°C
            </span>
            {weather.current.aqi !== null && (
              <span className="layer-pill">AQI {weather.current.aqi}</span>
            )}
          </div>
          <button type="button" className="secondary-btn" onClick={onPreviewBanner}>
            <BellRing size={14} />
            叫 {mName} 跳出上方通知
          </button>
        </div>
      </section>

      {/* ===== Core Bento Grid: Outfit + Umbrella & Outing ===== */}
      <div className="bento-grid">
        {/* Outfit Guidance */}
        <article className="glass-panel glass-card">
          <div className="card-kicker">
            <span className="card-kicker__left">
              <Shirt size={15} />
              今日穿搭建議
            </span>
            <span className="subtle-note tabular">
              {weather.today.minTemp}° – {weather.today.maxTemp}°C
            </span>
          </div>

          <h2 className="card-title">{briefing.outfit.headline}</h2>
          <p className="card-body">{briefing.outfit.detail}</p>

          <div className="layer-list">
            {briefing.outfit.layers.map((item) => (
              <span key={item} className="layer-pill">
                {item}
              </span>
            ))}
          </div>

          <div className="divider-line" />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="subtle-note tabular" style={{ color: 'var(--ink-secondary)' }}>
              {briefing.outfit.tempSwingNote}
            </div>
            {briefing.outfit.accessoryTips.map((tip) => (
              <div key={tip} className="subtle-note">
                · {tip}
              </div>
            ))}
          </div>
        </article>

        {/* Right Column: Umbrella + Free-Day Outing / Schedule */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Umbrella Verdict */}
          <article className="glass-panel glass-card">
            <div className="card-kicker">
              <span className="card-kicker__left">
                <Umbrella size={15} style={{ color: umbrellaTone }} />
                雨具判斷
              </span>
              <span className="subtle-note tabular" style={{ color: umbrellaTone, fontWeight: 600 }}>
                降雨 {weather.today.maxRainProb}%
              </span>
            </div>
            <h2 className="card-title">{briefing.umbrella.label}</h2>
            <p className="card-body">{briefing.umbrella.detail}</p>
          </article>

          {/* Outing vs Stay Home (highlighted when off-duty & free; still insightful otherwise) */}
          <article className="glass-panel glass-card">
            <div className="card-kicker">
              <span className="card-kicker__left">
                {briefing.outing.verdict === 'stay-home' ? (
                  <Home size={15} style={{ color: outingColor }} />
                ) : (
                  <Compass size={15} style={{ color: outingColor }} />
                )}
                {briefing.outing.applicable ? '今日休息無事 · 出門或宅家' : '戶外舒適度參考'}
              </span>
              <span className="subtle-note tabular" style={{ color: outingColor, fontWeight: 600 }}>
                出門指數 {briefing.outing.score}
              </span>
            </div>

            <h2 className="card-title">{briefing.outing.headline}</h2>
            <div className="outing-score-bar" aria-label={`出門指數 ${briefing.outing.score}`}>
              <div
                className="outing-score-fill"
                style={{ width: `${briefing.outing.score}%`, background: outingColor }}
              />
            </div>
            <p className="card-body">{briefing.outing.detail}</p>

            {briefing.outing.applicable ? (
              <div className="layer-list">
                {briefing.outing.ideas.map((idea) => (
                  <span key={idea} className="layer-pill">
                    {idea}
                  </span>
                ))}
              </div>
            ) : (
              <div className="subtle-note">
                {briefing.dayStatus.isOffWork
                  ? `你今天行事曆已有 ${briefing.dayStatus.events.length} 個安排，祝行程愉快。`
                  : '今天是工作日，這項指數會在你紅休或排休且無事時主動跳出建議。'}
              </div>
            )}
          </article>
        </div>
      </div>

      {/* ===== Tomorrow Holiday & Weather Preview ===== */}
      <section className="glass-panel glass-card">
        <div className="card-kicker">
          <span className="card-kicker__left">
            <CalendarHeart size={15} style={{ color: 'var(--accent-red)' }} />
            明日節日與天氣預告
          </span>
          <button
            type="button"
            onClick={onGoSchedule}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              fontSize: 12.5,
              color: 'var(--accent-blue)',
              fontWeight: 500,
            }}
          >
            查看完整行事曆
            <ChevronRight size={14} />
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
          }}
        >
          <div style={{ flex: '1 1 280px', display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div style={{ fontSize: 16.5, fontWeight: 600 }}>
              {briefing.tomorrowHolidayHighlight
                ? briefing.tomorrowHoliday?.name || '明日紅休預告'
                : '明天是一般日子，沒有特別節日'}
            </div>
            <p className="card-body">
              {briefing.tomorrowHolidayHighlight ||
                `明天預計${tomorrowDesc}，氣溫 ${weather.tomorrow.minTemp}°–${weather.tomorrow.maxTemp}°C，降雨機率 ${weather.tomorrow.maxRainProb}%。`}
            </p>
          </div>

          <div
            style={{
              padding: '11px 16px',
              borderRadius: 18,
              background: 'var(--glass-bg-subtle)',
              border: '1px solid var(--glass-border-subtle)',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            {renderWeatherIcon(weather.tomorrow.weatherCode, 22)}
            <div className="tabular">
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>
                明日 {weather.tomorrow.minTemp}°–{weather.tomorrow.maxTemp}°C
              </div>
              <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                {tomorrowDesc} · 降雨 {weather.tomorrow.maxRainProb}%
              </div>
            </div>
          </div>
        </div>

        {upcoming.length > 0 && (
          <>
            <div className="divider-line" />
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <span className="subtle-note">近期節日：</span>
              {upcoming.map((h) => (
                <span
                  key={h.date}
                  className={`status-chip ${h.isRedDay ? 'status-chip--red' : 'status-chip--amber'}`}
                >
                  {h.date.slice(5).replace('-', '/')} {h.name}
                  {h.isRedDay ? '（紅休）' : ''}
                </span>
              ))}
            </div>
          </>
        )}
      </section>

      {/* ===== Hourly Temperature & Rain Rhythm ===== */}
      <section className="glass-panel glass-card">
        <div className="card-kicker">
          <span className="card-kicker__left">
            <Droplets size={15} style={{ color: 'var(--accent-blue)' }} />
            今日氣溫變化與降雨節奏
          </span>
          <span className="subtle-note tabular">
            {weather.today.sunrise ? `日出 ${weather.today.sunrise.slice(11, 16)}` : ''}
            {weather.today.sunset ? ` · 日落 ${weather.today.sunset.slice(11, 16)}` : ''}
          </span>
        </div>

        <HourlyChart points={weather.hourlyToday} />

        <div className="metrics-strip">
          <div className="metric-cell">
            <span className="metric-cell__label">相對濕度</span>
            <span className="metric-cell__value tabular">{weather.current.humidity}%</span>
          </div>
          <div className="metric-cell">
            <span className="metric-cell__label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Wind size={12} /> 最大風速
            </span>
            <span className="metric-cell__value tabular">{weather.today.maxWindSpeed} km/h</span>
          </div>
          <div className="metric-cell">
            <span className="metric-cell__label">紫外線最高</span>
            <span className="metric-cell__value tabular">UV {weather.today.maxUvIndex}</span>
          </div>
          <div className="metric-cell">
            <span className="metric-cell__label">空氣品質 PM2.5</span>
            <span className="metric-cell__value tabular">
              {weather.current.pm25 !== null ? `${weather.current.pm25} μg/m³` : '—'}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
