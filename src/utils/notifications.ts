import { AppNotification, NavTab } from '../types';

const MAX_NOTIFICATIONS = 30;
let swRegistration: ServiceWorkerRegistration | null = null;
let audioCtx: AudioContext | null = null;

export function getNotificationsStorageKey(uid: string): string {
  return `kkfc_notifications_${uid}`;
}

export function getSoundPrefKey(uid: string): string {
  return `kkfc_sound_enabled_${uid}`;
}

export function loadStoredNotifications(uid: string): AppNotification[] {
  try {
    const raw = localStorage.getItem(getNotificationsStorageKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_NOTIFICATIONS);
  } catch {
    return [];
  }
}

export function saveStoredNotifications(uid: string, list: AppNotification[]): void {
  try {
    localStorage.setItem(getNotificationsStorageKey(uid), JSON.stringify(list.slice(0, MAX_NOTIFICATIONS)));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSoundEnabled(uid: string): boolean {
  try {
    const raw = localStorage.getItem(getSoundPrefKey(uid));
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
}

export function saveSoundEnabled(uid: string, enabled: boolean): void {
  try {
    localStorage.setItem(getSoundPrefKey(uid), enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    swRegistration = reg;
    return reg;
  } catch {
    return null;
  }
}

export async function requestPhoneNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    await registerServiceWorker();
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission;
  }
}

export async function showPhoneNotification(opts: {
  title: string;
  body: string;
  tab: NavTab;
  targetId?: string | null;
  tag?: string;
}): Promise<boolean> {
  if (!isNotificationSupported() || Notification.permission !== 'granted') return false;

  const notificationOptions: NotificationOptions & { vibrate?: number[] } = {
    body: opts.body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: opts.tag || `kkfc-${opts.tab}`,
    vibrate: [120, 60, 120],
    data: {
      tab: opts.tab,
      targetId: opts.targetId || null,
    },
  };

  try {
    const reg = swRegistration || (await navigator.serviceWorker?.getRegistration?.('/'));
    if (reg && typeof reg.showNotification === 'function') {
      await reg.showNotification(opts.title, notificationOptions);
      return true;
    }
  } catch {
    // fall back to window Notification below
  }

  try {
    const n = new Notification(opts.title, notificationOptions);
    n.onclick = () => {
      window.focus();
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}

export function playNotificationChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  } catch {
    // ignore autoplay restriction errors before user gesture
  }
}
