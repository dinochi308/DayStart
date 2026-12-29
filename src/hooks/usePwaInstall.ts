import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type InstallPlatform = 'ios' | 'android' | 'desktop';
export type InstallBrowser = 'in-app' | 'safari' | 'chromium' | 'other';

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    Boolean(window.matchMedia?.('(display-mode: standalone)').matches) ||
    Boolean(window.matchMedia?.('(display-mode: fullscreen)').matches) ||
    Boolean(nav.standalone)
  );
}

function detectEnvironment(): { platform: InstallPlatform; browser: InstallBrowser } {
  if (typeof navigator === 'undefined') {
    return { platform: 'desktop', browser: 'other' };
  }
  const ua = navigator.userAgent || '';
  const isIpadOs = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const isIos = /iPhone|iPad|iPod/i.test(ua) || isIpadOs;
  const isAndroid = /Android/i.test(ua);
  const platform: InstallPlatform = isIos ? 'ios' : isAndroid ? 'android' : 'desktop';

  // Common in-app WebViews (LINE, Instagram, Facebook, Threads, WeChat)
  const isInApp = /Line\/|Instagram|FBAN|FBAV|Threads|MicroMessenger/i.test(ua);
  if (isInApp) return { platform, browser: 'in-app' };

  const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|Chrome|Chromium|Edg/i.test(ua);
  if (isSafari) return { platform, browser: 'safari' };

  const isChromium = /Chrome|Chromium|Edg|CriOS|SamsungBrowser/i.test(ua);
  if (isChromium) return { platform, browser: 'chromium' };

  return { platform, browser: 'other' };
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandalone());
  const [guideOpen, setGuideOpen] = useState(false);
  const [{ platform, browser }] = useState(() => detectEnvironment());

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setGuideOpen(false);
    };

    const mq = window.matchMedia?.('(display-mode: standalone)');
    const handleDisplayChange = () => {
      if (detectStandalone()) setIsInstalled(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    mq?.addEventListener?.('change', handleDisplayChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
      mq?.removeEventListener?.('change', handleDisplayChange);
    };
  }, []);

  /**
   * Triggers native OS install prompt in one tap whenever supported;
   * otherwise opens the crisp visual platform-specific guide modal.
   */
  const triggerInstall = useCallback(async () => {
    if (isInstalled) return;
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          setIsInstalled(true);
        }
      } finally {
        setDeferredPrompt(null);
      }
      return;
    }
    setGuideOpen(true);
  }, [deferredPrompt, isInstalled]);

  return {
    isInstalled,
    canOneTapInstall: Boolean(deferredPrompt),
    platform,
    browser,
    guideOpen,
    openGuide: () => setGuideOpen(true),
    closeGuide: () => setGuideOpen(false),
    triggerInstall,
  };
}
