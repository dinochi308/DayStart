import React, { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { CapybaraMood, TopBannerNotification } from '../types';
import { CapybaraMascot } from './CapybaraMascot';

interface TopNotificationBannerProps {
  notification: TopBannerNotification | null;
  activeSeason: 'spring' | 'summer' | 'autumn' | 'winter';
  resolvedTone: 'light' | 'dark';
  onDismiss: () => void;
}

function accentToMood(accent: TopBannerNotification['accent']): CapybaraMood {
  switch (accent) {
    case 'rain':
      return 'rainy';
    case 'cozy':
      return 'cozy-home';
    case 'holiday':
      return 'holiday-outing';
    case 'sun':
      return 'sunny';
    default:
      return 'sunny';
  }
}

export const TopNotificationBanner: React.FC<TopNotificationBannerProps> = ({
  notification,
  activeSeason,
  resolvedTone,
  onDismiss,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    setExpanded(false);
    setLeaving(false);
  }, [notification?.id]);

  // Auto-dismiss gently after 14s unless user expanded it to read carefully
  useEffect(() => {
    if (!notification || expanded) return;
    const timer = window.setTimeout(() => {
      handleClose();
    }, 14_000);
    return () => window.clearTimeout(timer);
  }, [notification?.id, expanded]);

  if (!notification) return null;

  const handleClose = () => {
    setLeaving(true);
    window.setTimeout(() => {
      onDismiss();
    }, 260);
  };

  const bannerMood = notification.mood ?? accentToMood(notification.accent);
  const weatherFx = notification.weatherFx ?? 'none';
  const showWinterSnowCap = activeSeason === 'winter' || weatherFx === 'winter';
  const isDark = resolvedTone === 'dark';

  return (
    <div className="top-banner-host" role="status" aria-live="polite">
      <div
        className={`top-banner ${leaving ? 'top-banner--leaving' : ''}`}
        onClick={() => setExpanded((v) => !v)}
        title={expanded ? '點擊收合' : '點擊展開完整通知'}
      >
        {/* Restrained thinner micro-snow-cap on top banner in Winter mode */}
        {showWinterSnowCap && (
          <svg
            className="banner-winter-cap"
            viewBox="0 0 540 22"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="bannerSnowGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={isDark ? '#ebf1f7' : '#ffffff'} stopOpacity={isDark ? '0.88' : '0.98'} />
                <stop offset="100%" stopColor={isDark ? '#c6d4e4' : '#dce8f4'} stopOpacity={isDark ? '0.68' : '0.84'} />
              </linearGradient>
            </defs>
            <path
              d="M 4 17 C 2 9, 12 3, 28 3 C 88 1, 168 5, 248 2 C 330 0, 412 5, 496 3 C 520 2, 537 8, 536 17 C 534 20, 526 17, 514 14 C 482 10, 444 16, 402 13 C 360 10, 316 15, 270 12 C 224 9, 184 15, 140 13 C 96 11, 56 15, 24 16 C 12 18, 5 19, 4 17 Z"
              fill="url(#bannerSnowGrad)"
            />
          </svg>
        )}

        {weatherFx === 'winter' && (
          <div className="banner-fx banner-fx--winter" aria-hidden="true">
            <span className="banner-snow-dot banner-snow-dot--1" />
            <span className="banner-snow-dot banner-snow-dot--2" />
            <span className="banner-snow-dot banner-snow-dot--3" />
          </div>
        )}
        {weatherFx === 'rain' && (
          <div className="banner-fx banner-fx--rain" aria-hidden="true">
            <span className="banner-rain-bead banner-rain-bead--1" />
            <span className="banner-rain-bead banner-rain-bead--2" />
            <span className="banner-rain-bead banner-rain-bead--3" />
          </div>
        )}
        {weatherFx === 'sun' && <div className="banner-fx banner-fx--sun" aria-hidden="true" />}

        <div className="top-banner__row">
          <div className="top-banner__icon">
            <CapybaraMascot mood={bannerMood} size={46} />
          </div>

          <div className="top-banner__content">
            <div className="top-banner__meta">
              <span className="top-banner__app-label">DayStart · {notification.subtitle}</span>
              <button
                type="button"
                className="top-banner__close"
                aria-label="關閉通知"
                onClick={(e) => {
                  e.stopPropagation();
                  handleClose();
                }}
              >
                <X size={15} />
              </button>
            </div>

            <h3 className="top-banner__title">{notification.title}</h3>
            <p className="top-banner__body">{notification.body}</p>

            {notification.alerts && notification.alerts.length > 0 && (
              <div className="banner-alert-line" role="alert">
                <AlertTriangle size={13} style={{ flexShrink: 0 }} />
                <span>
                  CWA 警特報：
                  {notification.alerts.map((a) => `${a.phenomena}${a.significance}`).join('、')}
                </span>
              </div>
            )}

            {notification.tags.length > 0 && (
              <div className="top-banner__tags">
                {notification.tags.map((tag) => (
                  <span key={tag} className="top-banner__tag">
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="top-banner__grabber" />
      </div>
    </div>
  );
};
