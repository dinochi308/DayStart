import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Layers, RefreshCw, X } from 'lucide-react';
import { AggregatedWeather } from '../types';
import { CapybaraMascot } from './CapybaraMascot';

interface MultiSourceModalProps {
  open: boolean;
  weather: AggregatedWeather | null;
  loading: boolean;
  onClose: () => void;
  onRefresh: () => void;
}

export const MultiSourceModal: React.FC<MultiSourceModalProps> = ({
  open,
  weather,
  loading,
  onClose,
  onRefresh,
}) => {
  if (!open || !weather) return null;

  const okCount = weather.sources.filter((s) => s.status === 'ok').length;
  const alerts = weather.alerts ?? [];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="glass-panel glass-panel--strong modal-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="多方氣象資料校準"
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Layers size={19} style={{ color: 'var(--accent-blue)' }} />
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>多方氣象源融合校準</h2>
          </div>
          <button type="button" className="top-banner__close" onClick={onClose} aria-label="關閉">
            <X size={17} />
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
          <CapybaraMascot mood="thermo" size={74} interactive />
          <p className="card-body" style={{ margin: 0 }}>
            巴拉同時抓取台灣中央氣象署及歐、日、美與區域數值預報進行加權融合；當任一高權重模型預警陣雨時會自動提高降雨提醒敏感度，降低出門淋雨的機率。
          </p>
        </div>

        {/* Active CWA County Weather Alerts */}
        {alerts.length > 0 && (
          <div className="modal-alert-box" role="alert">
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <span style={{ fontWeight: 600, fontSize: 13 }}>台灣在地天氣警特報（CWA）</span>
              <span style={{ fontSize: 12.5, opacity: 0.92 }}>
                {alerts.map((a) => a.description || `${a.phenomena}${a.significance}`).join('、')}
              </span>
            </div>
          </div>
        )}

        <div className="metrics-strip" style={{ marginBottom: 16, gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <div className="metric-cell">
            <span className="metric-cell__label">有效來源</span>
            <span className="metric-cell__value tabular">{okCount} 個模型</span>
          </div>
          <div className="metric-cell">
            <span className="metric-cell__label">模型一致度</span>
            <span className="metric-cell__value tabular">{okCount > 1 ? `${weather.confidence}%` : '—'}</span>
          </div>
          <div className="metric-cell">
            <span className="metric-cell__label">氣溫最大差異</span>
            <span className="metric-cell__value tabular">±{weather.tempSpread}°C</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {weather.sources.map((src) => {
            const isCwa = src.id === 'cwa';
            return (
              <div
                key={src.id}
                style={{
                  padding: '13px 15px',
                  borderRadius: 16,
                  background: isCwa && src.status === 'ok' ? 'var(--accent-warm-soft)' : 'var(--glass-bg-subtle)',
                  border:
                    isCwa && src.status === 'ok'
                      ? '1px solid var(--accent-warm)'
                      : '1px solid var(--glass-border-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 600 }}>
                    {src.status === 'ok' ? (
                      <CheckCircle2 size={15} style={{ color: 'var(--accent-green)', flexShrink: 0 }} />
                    ) : (
                      <AlertCircle size={15} style={{ color: 'var(--ink-tertiary)', flexShrink: 0 }} />
                    )}
                    <span>{src.shortName}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--ink-tertiary)', marginTop: 2 }} className="tabular">
                    {src.provider} · 融合權重 {Math.round(src.weight * 100)}%
                  </div>
                </div>

                {src.status === 'ok' ? (
                  <div style={{ textAlign: 'right', flexShrink: 0 }} className="tabular">
                    <div style={{ fontSize: 15, fontWeight: 600 }}>
                      {src.todayMin}°–{src.todayMax}°C
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--accent-blue)' }}>
                      降雨 {src.maxRainProb}%
                    </div>
                  </div>
                ) : (
                  <span style={{ fontSize: 12, color: 'var(--ink-tertiary)', textAlign: 'right' }}>
                    {src.status === 'disabled' ? '已關閉' : src.errorMessage || '暫時無法連線'}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span className="subtle-note tabular">
              更新時間：{new Date(weather.fetchedAt).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' })}
            </span>
            <span className="subtle-note" style={{ fontSize: 11.5, opacity: 0.85 }}>
              資料來源：交通部中央氣象署
            </span>
          </div>
          <button type="button" className="primary-btn" onClick={onRefresh} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            立即重新校準
          </button>
        </div>
      </div>
    </div>
  );
};
