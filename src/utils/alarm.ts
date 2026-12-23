// Loud 7-minute training alarm synthesizer using Web Audio API + Vibration API

export const TRAINING_ALARM_DURATION_SEC = 7 * 60; // 420 seconds (7 minutes)

let alarmAudioCtx: AudioContext | null = null;
let alarmIntervalId: number | null = null;
let alarmVibrateId: number | null = null;
let alarmActive = false;

export function getAlarmDismissedKey(uid: string, sessionId: string): string {
  return `kkfc_training_alarm_done_${uid}_${sessionId}`;
}

export function isAlarmDoneForSession(uid: string, sessionId: string): boolean {
  try {
    return window.localStorage.getItem(getAlarmDismissedKey(uid, sessionId)) === '1';
  } catch {
    return false;
  }
}

export function markAlarmDoneForSession(uid: string, sessionId: string): void {
  try {
    window.localStorage.setItem(getAlarmDismissedKey(uid, sessionId), '1');
  } catch {
    // Ignore storage errors
  }
}

export function unlockAlarmAudio(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    if (!alarmAudioCtx) {
      alarmAudioCtx = new AudioContextClass();
    }
    if (alarmAudioCtx.state === 'suspended') {
      void alarmAudioCtx.resume();
    }
  } catch {
    // Ignore audio context init errors
  }
}

function playSirenBurst(): void {
  if (!alarmAudioCtx) unlockAlarmAudio();
  if (!alarmAudioCtx) return;

  try {
    if (alarmAudioCtx.state === 'suspended') {
      void alarmAudioCtx.resume();
    }
    const now = alarmAudioCtx.currentTime;

    // Loud urgent dual-tone alarm burst (classic football siren feel)
    const freqs = [920, 1240, 920, 1240];
    freqs.forEach((freq, i) => {
      if (!alarmAudioCtx) return;
      const start = now + i * 0.16;
      const osc = alarmAudioCtx.createOscillator();
      const gain = alarmAudioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.65, start + 0.02);
      gain.gain.setValueAtTime(0.65, start + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.155);

      osc.connect(gain);
      gain.connect(alarmAudioCtx.destination);
      osc.start(start);
      osc.stop(start + 0.16);
    });
  } catch {
    // Ignore autoplay errors prior to user gesture
  }
}

export function startTrainingAlarm(): void {
  if (alarmActive || typeof window === 'undefined') return;
  alarmActive = true;

  unlockAlarmAudio();
  playSirenBurst();

  alarmIntervalId = window.setInterval(() => {
    if (!alarmActive) return;
    playSirenBurst();
  }, 950);

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([500, 180, 500, 180, 500]);
    } catch {
      // Ignore vibration errors
    }
    alarmVibrateId = window.setInterval(() => {
      if (!alarmActive) return;
      try {
        navigator.vibrate([500, 180, 500, 180, 500]);
      } catch {
        // Ignore
      }
    }, 2200);
  }
}

export function stopTrainingAlarm(): void {
  alarmActive = false;
  if (alarmIntervalId !== null) {
    window.clearInterval(alarmIntervalId);
    alarmIntervalId = null;
  }
  if (alarmVibrateId !== null) {
    window.clearInterval(alarmVibrateId);
    alarmVibrateId = null;
  }
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(0);
    } catch {
      // Ignore
    }
  }
}

export function isTrainingAlarmActive(): boolean {
  return alarmActive;
}
