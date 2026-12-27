import React, { useEffect, useRef, useState } from 'react';
import {
  BellRing,
  CalendarHeart,
  ChevronRight,
  Compass,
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
import { AggregatedWeather, DayWorkStatus, MorningBriefing, SeasonKey } from '../types';
import type { CwaBundle } from '../services/cwaService';
import { resolveWeatherDisplay, weatherCodeToZh } from '../services/weatherAggregator';
import { getUpcomingNotableHolidays } from '../data/taiwanHolidays';
import { renderWeatherIcon } from './HourlyChart';
import { clock, isNightAt } from '../services/dayPlan';
import { Commute, Forecast, TomorrowList, type PlanProps } from './DayPlan';
import { CapybaraMascot } from './CapybaraMascot';
import { SeasonCard } from './SeasonCard';

interface TodayViewProps {
  planProps: PlanProps;
  weather: AggregatedWeather | null;
  briefing: MorningBriefing | null;
  loading: boolean;
  targetNotifyTime: string | null;
  partial: CwaBundle | null;
  dayStatus: DayWorkStatus;
  mascotName: string;
  activeSeason: SeasonKey;
  resolvedTone: 'light' | 'dark';
  onRefresh: () => void;
  onPreviewBanner: () => void;
  onOpenSources: () => void;
  onGoSchedule: () => void;
}

const WEEKDAYS_ZH = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];

export const TodayView: React.FC<TodayViewProps> = ({
  weather, planProps,
  briefing,
  loading,
  targetNotifyTime,
  partial,
  dayStatus,
  mascotName,
  activeSeason,
  resolvedTone,
  onRefresh,
  onPreviewBanner,
  onOpenSources,
  onGoSchedule,
}) => {
  const mName = mascotName.trim() || '巴拉';
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const highlightTimerRef = useRef(0);

  useEffect(() => {
    return () => {
      window.clearTimeout(highlightTimerRef.current);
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

  if ((!weather || !briefing) && (!loading || weather || partial)) {
    const stamp = partial?.updatedAt ?? weather?.fetchedAt;
    const updated = stamp && new Date(stamp).toLocaleTimeString('zh-TW', {
      hour: '2-digit', minute: '2-digit', hour12: false,
    });
    return (
      <SeasonCard season={activeSeason} resolvedTone={resolvedTone} className="forecast-status">
        <CapybaraMascot mood="thermo" size={100} />
        <h2 className="card-title" role="status">
          {partial ? '中央氣象署預報' : weather ? '目前無法更新天氣' : '暫時無法取得天氣'}
        </h2>
        {partial ? (
          <>
            <p className="card-body">{partial.township || partial.county} · {partial.todayMin}°–{partial.todayMax}°C · 降雨 {partial.maxRainProb}%</p>
            {!!partial.alerts.length && (
              <div role="alert" className="modal-alert-box">
                {partial.alerts.map(a => a.description || a.phenomena + a.significance).join('、')}
              </div>
            )}
          </>
        ) : weather ? (
          <p className="card-body">
            {weather.location.name} 上次紀錄 · {Math.round(weather.current.temp)}°C · {weatherCodeToZh(weather.current.weatherCode).label}
          </p>
        ) : null}
        <p className="subtle-note">
          {updated ? `最後更新 ${updated}，完整預報恢復後再提供出門建議。` : '請稍後重試，班表和行程仍然可以使用。'}
        </p>
        <button className="primary-btn" type="button" onClick={onRefresh} disabled={loading}>
          <RefreshCw size={14} className={loading ? 'spin' : ''} />{loading ? '更新中…' : '重新整理'}
        </button>
        <button type="button" className="secondary-btn" onClick={onGoSchedule}>
          <CalendarHeart size={15} /> 今日 · {dayStatus.reasonTitle} <ChevronRight size={14} />
        </button>
        <Commute plan={{ ...planProps, weather: null }} onSchedule={onGoSchedule} />
        <TomorrowList plan={{ ...planProps, weather: null }} />
      </SeasonCard>
    );
  }

  if (!weather || !briefing) {
    return (
      <SeasonCard
        season={activeSeason}
        resolvedTone={resolvedTone}
        cardIndex={0}
        className="today-loading-card"
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '16px 0' }}>
          <CapybaraMascot mood="thermo" size={112} />
          <p className="card-body" style={{ marginTop: 6 }}>{mName} 正在拿溫度計幫你比對多方氣象與今日行事曆…</p>
        </div>
      </SeasonCard>
    );
  }

  const now = planProps.now;
  const night = isNightAt(weather, weather.today.date + 'T' + clock(now), true);
  const dateLabel = `${now.getMonth() + 1} 月 ${now.getDate()} 日 ${WEEKDAYS_ZH[now.getDay()]}`;
  const currentDesc = weatherCodeToZh(weather.current.weatherCode).label;
  const tomorrowDesc = resolveWeatherDisplay(weather.tomorrow.weatherCode, weather.tomorrow.maxRainProb).label;
  const okSources = weather.sources.filter((s) => s.status === 'ok').length;
  const upcoming = getUpcomingNotableHolidays(dayStatus.date, 14).slice(0, 3);
  const activeAlerts = weather.alerts ?? [];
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
      {/* ===== 1. Centered Minimalist Hero Weather Section (3 Balanced Rows) ===== */}
      <section className="hero-section">
        {/* Row 1: Date + Holiday/Work Badge */}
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

        {/* Row 2: Big Temperature + Weather Condition & Hi/Lo/Feels-Like */}
        <div className="hero-temp-row">
          <span className="hero-temp tabular">{Math.round(weather.current.temp)}°</span>
          <div className="hero-condition-col">
            <div className="hero-condition">
              {renderWeatherIcon(weather.current.weatherCode, 22, undefined, night)}
              <span>{currentDesc}</span>
            </div>
            <div className="hero-hilo tabular">
              <span>高 {weather.today.maxTemp}°</span>
              <span className="hero-hilo__sep" aria-hidden="true">·</span>
              <span>低 {weather.today.minTemp}°</span>
              <span className="hero-hilo__sep" aria-hidden="true">·</span>
              <span>體感 {Math.round(weather.current.apparentTemp)}°</span>
            </div>
          </div>
        </div>

        {/* Row 3: Multi-Source Consensus Pill + Optional Alert Chip + Refresh */}
        <div className="hero-meta-right">
          <button type="button" className="source-trust-btn" onClick={onOpenSources}>
            <span className="trust-dot" />
            <Layers size={13} />
            <span className="tabular">
              {okSources > 1 ? `${okSources} 氣象源融合 · 一致度 ${weather.confidence}%` : '單一氣象來源'}
            </span>
          </button>
          {activeAlerts.length > 0 && (
            <button
              type="button"
              className="status-chip status-chip--amber"
              style={{ cursor: 'pointer' }}
              onClick={onOpenSources}
              title="查看 CWA 天氣警特報詳情"
            >
              <Sparkles size={12} />
              <span>{activeAlerts[0].phenomena}{activeAlerts[0].significance}</span>
            </button>
          )}
          <button
            type="button"
            className="source-trust-btn source-trust-btn--icon"
            onClick={onRefresh}
            disabled={loading}
            aria-label="重新整理氣象資料"
            title="重新整理多方氣象"
          >
            <RefreshCw size={13} className={loading ? 'spin' : ''} />
          </button>
        </div>
      </section>

      {/* ===== 2. Clean Minimalist Humanized Whisper (Card 0) ===== */}
      <SeasonCard
        as="section"
        season={activeSeason}
        resolvedTone={resolvedTone}
        cardIndex={0}
        className="whisper-panel"
        ariaLabel={briefing.isNightMode ? '明日預告提醒' : '今日晨間問候'}
      >
        <div className="whisper-header">
          <div className="whisper-greeting">
            {night ? (
              <Moon size={18} style={{ color: 'var(--accent-blue)' }} />
            ) : (
              <Sun size={18} style={{ color: 'var(--accent-amber)' }} />
            )}
            <span>{briefing.whisperHeaderTitle}</span>
          </div>
          <span className="whisper-time-hint tabular">
            {targetNotifyTime ? `今日提醒 · ${targetNotifyTime}` : '已關閉每日提醒'}
          </span>
        </div>

        <p className="whisper-text">{briefing.humanSummary}</p>

        <div className="whisper-footer">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              type="button"
              className="layer-pill layer-pill--link tabular"
              onClick={() => jumpToSection(briefing.isNightMode ? 'card-tomorrow' : 'card-umbrella')}
              title={briefing.isNightMode ? '前往明日預告' : '前往雨具判斷卡片'}
            >
              {briefing.isNightMode ? '明日降雨 ' : '降雨最高 '}{briefing.isNightMode ? weather.tomorrow.maxRainProb : weather.today.maxRainProb}%
            </button>
            <button
              type="button"
              className="layer-pill layer-pill--link tabular"
              onClick={() => jumpToSection(briefing.isNightMode ? 'card-tomorrow' : 'card-outfit')}
              title={briefing.isNightMode ? '前往明日預告' : '前往穿搭與溫差卡片'}
            >
              {briefing.isNightMode ? `明日溫差 ${weather.tomorrow.maxTemp - weather.tomorrow.minTemp}` : `日夜溫差 ${tempSwing}`}°C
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
      </SeasonCard>

      <SeasonCard season={activeSeason} resolvedTone={resolvedTone} cardIndex={1}>
        <Commute plan={planProps} onSchedule={onGoSchedule} />
      </SeasonCard>

      <SeasonCard
        as="section"
        id="card-hourly"
        season={activeSeason}
        resolvedTone={resolvedTone}
        cardIndex={2}
      >
        <Forecast weather={weather} now={planProps.now} />
        <div className="subtle-note plan-foot tabular">
          {weather.today.sunrise ? `日出 ${weather.today.sunrise.slice(11, 16)}` : ''}
          {weather.today.sunset ? ` · 日落 ${weather.today.sunset.slice(11, 16)}` : ''}
        </div>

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
      </SeasonCard>

      <SeasonCard season={activeSeason} resolvedTone={resolvedTone} cardIndex={3}>
        <TomorrowList plan={planProps} />
      </SeasonCard>

      {/* ===== 4. Core Bento Grid: Outfit (Card 2) + Umbrella (Card 3) & Outing (Card 4) ===== */}
      <div className="bento-grid">
        <SeasonCard
          as="article"
          id="card-outfit"
          season={activeSeason}
          resolvedTone={resolvedTone}
          cardIndex={4}
          className={highlightedId === 'card-outfit' ? 'card-highlight-pulse' : ''}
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
        </SeasonCard>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <SeasonCard
            as="article"
            id="card-umbrella"
            season={activeSeason}
            resolvedTone={resolvedTone}
            cardIndex={5}
            className={highlightedId === 'card-umbrella' ? 'card-highlight-pulse' : ''}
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
          </SeasonCard>

          <SeasonCard
            as="article"
            id="card-outing"
            season={activeSeason}
            resolvedTone={resolvedTone}
            cardIndex={6}
            className={briefing.isNightMode ? 'glass-card--night-muted' : ''}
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
          </SeasonCard>
        </div>
      </div>

      {/* ===== 5. Tomorrow Holiday & Weather Preview (Card 5 — Even Mirrored) ===== */}
      <SeasonCard
        as="section"
        id="card-tomorrow"
        season={activeSeason}
        resolvedTone={resolvedTone}
        cardIndex={7}
      >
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
                ? briefing.tomorrowHoliday?.name || '明日班表'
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
                </span>
              ))}
            </div>
          </>
        )}
      </SeasonCard>
    </div>
  );
};
