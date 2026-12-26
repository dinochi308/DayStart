import React, { useEffect, useState } from 'react';
import { CloudRain, Coffee, Sparkles, Sun, Umbrella, X } from 'lucide-react';
import { TopBannerNotification } from '../types';

interface TopNotificationBannerProps {
  notification: TopBannerNotification | null;
  onDismiss: () => void;
}

export const TopNotificationBanner: React.FC<TopNotificationBannerProps> = ({
  notification,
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

  const renderIcon = () => {
    switch (notification.accent) {
      case 'rain':
        return <CloudRain size={20} strokeWidth={2} />;
      case 'sun':
        return <Sun size={20} strokeWidth={2} />;
      case 'holiday':
        return <Sparkles size={20} strokeWidth={2} />;
      case 'cozy':
        return <Coffee size={20} strokeWidth={2} />;
      default:
        return <Umbrella size={20} strokeWidth={2} />;
    }
  };

  return (
    <div className="top-banner-host" role="status" aria-live="polite">
      <div
        className={`top-banner ${leaving ? 'top-banner--leaving' : ''}`}
        onClick={() => setExpanded((v) => !v)}
        title={expanded ? '點擊收合' : '點擊展開完整通知'}
      >
        <div className="top-banner__row">
          <div className={`top-banner__icon top-banner__icon--${notification.accent}`}>
            {renderIcon()}
          </div>

          <div className="top-banner__content">
            <div className="top-banner__meta">
              <span className="top-banner__app-label">DayStart 晨光 · {notification.subtitle}</span>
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
            <p className={`top-banner__body ${expanded ? '' : 'top-banner__body--clamped'}`}>
              {notification.body}
            </p>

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
