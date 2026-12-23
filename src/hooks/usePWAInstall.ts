import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

// Global singleton so `beforeinstallprompt` is captured from millisecond 0
// even when the Install button lives inside a closed mobile menu drawer.
let globalDeferredPrompt: BeforeInstallPromptEvent | null = null;
let globalIsInstalled = false;
let listenersInitialized = false;
const subscribers = new Set<() => void>();

function notifySubscribers() {
  subscribers.forEach((fn) => fn());
}

export function initPWAInstallListener(): void {
  if (typeof window === 'undefined' || listenersInitialized) return;
  listenersInitialized = true;

  const media = window.matchMedia('(display-mode: standalone)');
  const checkStandalone = () => {
    const standalone =
      media.matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    globalIsInstalled = standalone;
    notifySubscribers();
  };
  checkStandalone();
  media.addEventListener?.('change', checkStandalone);

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    globalDeferredPrompt = e as BeforeInstallPromptEvent;
    notifySubscribers();
  });

  window.addEventListener('appinstalled', () => {
    globalIsInstalled = true;
    globalDeferredPrompt = null;
    notifySubscribers();
  });
}

// Start listening immediately on module load
initPWAInstallListener();

export function usePWAInstall() {
  const [, forceUpdate] = useState(0);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);

  useEffect(() => {
    initPWAInstallListener();
    const cb = () => forceUpdate((n) => n + 1);
    subscribers.add(cb);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));
    setIsAndroid(/android/.test(ua));
    setIsInAppBrowser(/instagram|fbav|fban|messenger|whatsapp|line|tiktok|webview|wv\)/.test(ua));

    // Sync immediately in case global state changed before mount
    cb();

    return () => {
      subscribers.delete(cb);
    };
  }, []);

  const install = async (): Promise<boolean> => {
    if (!globalDeferredPrompt) return false;
    const promptEvent = globalDeferredPrompt;
    globalDeferredPrompt = null;
    notifySubscribers();
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      if (outcome === 'accepted') {
        globalIsInstalled = true;
        notifySubscribers();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  return {
    isInstallable: Boolean(globalDeferredPrompt),
    isInstalled: globalIsInstalled,
    isIOS,
    isAndroid,
    isInAppBrowser,
    install,
  };
}
