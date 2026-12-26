import React, { useEffect, useRef, useState } from 'react';
import {
  BellRing,
  CalendarHeart,
  ChevronRight,
  Compass,
  Droplets,
  Home,
  Layers,
  Moon,
  RefreshCw,
  Shirt,
  Sparkles,
  Sun,
  Umbrella,
  Wind,
} from 'lucide-react';
import { AggregatedWeather, MorningBriefing } from '../types';
import { resolveWeatherDisplay } from '../services/weatherAggregator';
import { getUpcomingNotableHolidays } from '../data/taiwanHolidays';
import { HourlyChart, renderWeatherIcon } from './HourlyChart';
import { CapybaraMascot } from './CapybaraMascot';

interface TodayViewProps {
  weather: AggregatedWeather | null;
  briefing: MorningBriefing | null;
  loading: boolean;
  targetNotifyTime: string;
  mascotName: string;
  onRefresh: () => void;
  onPreviewBanner: () => void;
  onOpenSources: () => void;
  onGoSchedule: () => void;
}

const WEEKDAYS_ZH = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];

// Strictly <= 10 characters lazy Capybara quotes for the Hero tap easter egg
const LAZY_QUOTES = [
  '今天風大，橘子要飛了',
  '不想出門也沒關係',
  '再躺五分鐘就好',
  '慢一點也來得及喔',
  '今天先當隻廢水豚',
  '橘子還在，穩的啦',
  '深呼吸，慢慢來',
  '先喝口水再出發吧',
  '有我在不用著急喔',
  '發呆也是正經事',
  '被窩引力有點強喔',
  '今日份好運已送達',
];

export const TodayView: React.FC<TodayViewProps> = ({
  weather,
  briefing,
  loading,
  targetNotifyTime,
  mascotName,
  onRefresh,
  onPreviewBanner,
  onOpenSources,
  onGoSchedule,
}) => {
  const mName = mascotName.trim() || '巴拉';
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [capyBubble, setCapyBubble] = useState<{ text: string; key: number } | null>(null);
  const [capyBouncing, setCapyBouncing] = useState(false);

  const highlightTimerRef = useRef(0);
  const bubbleTimerRef = useRef(0);
  const bounceTimerRef = useRef(0);
  const lastQuoteIdxRef = useRef(-1);

  useEffect(() => {
    return () => {
      window.clearTimeout(highlightTimerRef.current);
      window.clearTimeout(bubbleTimerRef.current);
      window.clearTimeout(bounceTimerRef.current);
    };
  }, []);

  const jumpToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setHighlightedId(id);
    window.clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedId(null);
    }, 1150);
  };

  const handleHeroCapyTap = () => {
    let idx = Math.floor(Math.random() * LAZY_QUOTES.length);
    if (idx === lastQuoteIdxRef.current) {
      idx = (idx + 1) % LAZY_QUOTES.length;
    }
    lastQuoteIdxRef.current = idx;

    setCapyBouncing(false);
    window.requestAnimationFrame(() => {
      setCapyBouncing(true);
    });
    window.clearTimeout(bounceTimerRef.current);
    bounceTimerRef.current = window.setTimeout(() => setCapyBouncing(false), 440);

    setCapyBubble({ text: LAZY_QUOTES[idx], key: Date.now() });
    window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => setCapyBubble(null), 2500);
  };

  if (!weather || !briefing) {
    return (
      <div className="glass-panel glass-card" style={{ padding: 36, alignItems: 'center', textAlign: 'center' }}>
        <CapybaraMascot mood="thermo" size={112} />
        <p className="card-body" style={{ marginTop: 6 }}>{mName} 正在拿溫度計幫你比對多方氣象與今日行事曆…</p>
      </div>
    );
  }

  const now = new Date();
  const dateLabel = `${now.getMonth() + 1} 月 ${now.getDate()} 日 ${WEEKDAYS_ZH[now.getDay()]}`;
  const currentDesc = resolveWeatherDisplay(weather.current.weatherCode, weather.today.maxRainProb).label;
  const tomorrowDesc = resolveWeatherDisplay(weather.tomorrow.weatherCode, weather.tomorrow.maxRainProb).label;
  const okSources = weather.sources.filter((s) => s.status === 'ok').length;
  const upcoming = getUpcomingNotableHolidays(weather.today.date, 14).slice(0, 3);
  const tempSwing = weather.today.maxTemp - weather.today.minTemp;

  const umbrellaTone =
    briefing.umbrella.needed === 'must'
      ? 'var(--accent-blue)'
      : briefing.umbrella.needed === 'recommended'
        ? 'var(--accent-amber)'
        : 'var(--accent-green)';

  const activeOuting = briefing.isNightMode ? briefing.tomorrowOuting : briefing.outing;
  const outingColor =
    activeOuting.verdict === 'go-out'
      ? 'var(--accent-green)'
      : activeOuting.verdict === 'stay-home'
        ? 'var(--accent-blue)'
        : 'var(--accent-amber)';

  return (
    <div className="today-stack">
      {/* ===== 1. Hero Atmospheric Summary + Dynamic Capybara Companion ===== */}
      <section className="hero-section">
        <div className="hero-date-line">
          <span className="tabular">{dateLabel}</span>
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
                {renderWeatherIcon(weather.current.weatherCode, 22, weather.today.maxRainProb)}
                <span>{currentDesc}</span>
              </div>
              <div className="hero-hilo tabular">
                <span>高 {weather.today.maxTemp}°</span>
                <span>低 {weather.today.minTemp}°</span>
                <span>體感 {Math.round(weather.current.apparentTemp)}°</span>
              </div>
            </div>

            {/* Dynamic Wardrobe Hero Capybara with Tap Easter Egg */}
            <div className="hero-mascot-slot">
              {capyBubble && (
                <div key={capyBubble.key} className="hero-capy-bubble" role="status" aria-live="polite">
                  {capyBubble.text}
                </div>
              )}
              <div className={`hero-capy-stage ${capyBouncing ? 'hero-capy-stage--bounce' : ''}`}>
                <CapybaraMascot
                  mood={briefing.heroCapyMood}
                  size={88}
                  interactive
                  onPet={handleHeroCapyTap}
                />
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

      {/* ===== 2. Clean Minimalist Humanized Whisper (Daytime Today / Nighttime Tomorrow) ===== */}
      <section className="glass-panel whisper-panel" aria-label={briefing.isNightMode ? '明日預告提醒' : '今日晨間問候'}>
        <div className="whisper-header">
          <div className="whisper-greeting">
            {briefing.isNightMode ? (
              <Moon size={18} style={{ color: 'var(--accent-blue)' }} />
            ) : (
              <Sun size={18} style={{ color: 'var(--accent-amber)' }} />
            )}
            <span>{briefing.whisperHeaderTitle}</span>
          </div>
          <span className="whisper-time-hint tabular">每日 {targetNotifyTime} 上方通知</span>
        </div>

        <p className="whisper-text">{briefing.humanSummary}</p>

        <div className="whisper-footer">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              type="button"
              className="layer-pill layer-pill--link tabular"
              onClick={() => jumpToSection('card-umbrella')}
              title="前往雨具判斷卡片"
            >
              降雨最高 {weather.today.maxRainProb}%
            </button>
            <button
              type="button"
              className="layer-pill layer-pill--link tabular"
              onClick={() => jumpToSection('card-outfit')}
              title="前往穿搭與溫差卡片"
            >
              日夜溫差 {tempSwing}°C
            </button>
            {weather.current.aqi !== null && (
              <button
                type="button"
                className="layer-pill layer-pill--link tabular"
                onClick={() => jumpToSection('metric-aqi')}
                title="前往空氣品質指標"
              >
                AQI {weather.current.aqi}
              </button>
            )}
          </div>
          <button type="button" className="secondary-btn" onClick={onPreviewBanner}>
            <BellRing size={14} />
            叫 {mName} 跳出上方通知
          </button>
        </div>
      </section>

      {/* ===== 3. Hourly Temperature & Rain Rhythm (Moved Directly Below Whisper) ===== */}
      <section id="card-hourly" className="glass-panel glass-card">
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
          <div
            id="metric-aqi"
            className={`metric-cell ${highlightedId === 'metric-aqi' ? 'card-highlight-pulse' : ''}`}
          >
            <span className="metric-cell__label tabular">
              空氣品質{weather.current.aqi !== null ? ` · AQI ${weather.current.aqi}` : ''}
            </span>
            <span className="metric-cell__value tabular">
              {weather.current.pm25 !== null ? `PM2.5 ${weather.current.pm25} μg/m³` : '—'}
            </span>
          </div>
        </div>
      </section>

      {/* ===== 4. Core Bento Grid: Outfit + Umbrella & Outing ===== */}
      <div className="bento-grid">
        {/* Outfit Guidance */}
        <article
          id="card-outfit"
          className={`glass-panel glass-card ${highlightedId === 'card-outfit' ? 'card-highlight-pulse' : ''}`}
        >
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

        {/* Right Column: Umbrella + Free-Day Outing */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <article
            id="card-umbrella"
            className={`glass-panel glass-card ${highlightedId === 'card-umbrella' ? 'card-highlight-pulse' : ''}`}
          >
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

          <article
            id="card-outing"
            className={`glass-panel glass-card ${briefing.isNightMode ? 'glass-card--night-muted' : ''}`}
          >
            <div className="card-kicker">
              <span className="card-kicker__left">
                {briefing.isNightMode ? (
                  <Moon size={15} style={{ color: 'var(--ink-secondary)' }} />
                ) : activeOuting.verdict === 'stay-home' ? (
                  <Home size={15} style={{ color: outingColor }} />
                ) : (
                  <Compass size={15} style={{ color: outingColor }} />
                )}
                {briefing.isNightMode
                  ? '深夜休息 · 明日戶外參考'
                  : briefing.outing.applicable
                    ? '今日休息無事 · 出門或宅家'
                    : '戶外舒適度參考'}
              </span>
              <span className="subtle-note tabular" style={{ color: outingColor, fontWeight: 600 }}>
                {briefing.isNightMode ? '明日指數' : '出門指數'} {activeOuting.score}
              </span>
            </div>

            {briefing.isNightMode ? (
              <>
                <h2 className="card-title">早點休息，明天再出門</h2>
                <div className="outing-score-bar" aria-label={`明日出門指數 ${activeOuting.score}`}>
                  <div
                    className="outing-score-fill"
                    style={{ width: `${activeOuting.score}%`, background: outingColor }}
                  />
                </div>
                <p className="card-body">
                  夜深了先好好充電，明天戶外舒適度參考為 <span className="tabular">{activeOuting.score}</span> 分（{activeOuting.headline}）。
                </p>
              </>
            ) : (
              <>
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
                      : '今天是工作日，這項指數會在你放假或排休且無事時主動跳出建議。'}
                  </div>
                )}
              </>
            )}
          </article>
        </div>
      </div>

      {/* ===== 5. Tomorrow Holiday & Weather Preview ===== */}
      <section id="card-tomorrow" className="glass-panel glass-card">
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
                ? briefing.tomorrowHoliday?.name || '明日放假預告'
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
            {renderWeatherIcon(weather.tomorrow.weatherCode, 22, weather.tomorrow.maxRainProb)}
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
                  className={`status-chip tabular ${h.isRedDay ? 'status-chip--red' : 'status-chip--amber'}`}
                >
                  {h.date.slice(5).replace('-', '/')} {h.name}
                  {h.isRedDay ? '（放假）' : ''}
                </span>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
};
