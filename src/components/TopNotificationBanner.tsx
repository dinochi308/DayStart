import React, { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { CapybaraMood, TopBannerNotification } from '../types';
import { CapybaraMascot } from './CapybaraMascot';
import { SnowCap } from './SnowCap';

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
        {showWinterSnowCap && <SnowCap thin dark={isDark} />}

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
