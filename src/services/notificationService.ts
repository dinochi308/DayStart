import { TopBannerNotification } from '../types';

export type NotificationPermissionState = NotificationPermission | 'unsupported';

export function getNotificationPermission(): NotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestSystemNotificationPermission(): Promise<NotificationPermissionState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

/**
 * Fires an OS-level top notification banner (macOS / Windows / Android / iOS Home Screen PWA)
 * in addition to DayStart's in-app Apple Liquid Glass top banner.
 */
export async function fireSystemNotification(banner: TopBannerNotification): Promise<boolean> {
  if (getNotificationPermission() !== 'granted') return false;

  const options: NotificationOptions = {
    body: banner.body,
    icon: './capy/icon.webp',
    badge: './capy/icon.webp',
    tag: 'daystart-morning-briefing',
    silent: false,
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(banner.title, options);
        return true;
      }
    }
    new Notification(banner.title, options);
    return true;
  } catch {
    return false;
  }
}

export function registerServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}
