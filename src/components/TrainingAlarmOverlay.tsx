import React, { useEffect, useState } from 'react';
import { AlarmClock, Check, Clock, MapPin, Volume2, X } from 'lucide-react';
import { TrainingAttendanceStatus, TrainingSession } from '../types';
import { formatMatchDate, formatMatchTime } from '../utils/storage';
import {
  TRAINING_ALARM_DURATION_SEC,
  startTrainingAlarm,
  stopTrainingAlarm,
  unlockAlarmAudio,
} from '../utils/alarm';

interface TrainingAlarmOverlayProps {
  session: TrainingSession;
  isTestMode?: boolean;
  onRespond: (status: TrainingAttendanceStatus) => Promise<void>;
  onAutoTimeout: () => void;
}

function formatCountdown(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const TrainingAlarmOverlay: React.FC<TrainingAlarmOverlayProps> = ({
  session,
  isTestMode = false,
  onRespond,
  onAutoTimeout,
}) => {
  const [remainingSec, setRemainingSec] = useState<number>(() => {
    if (isTestMode) return TRAINING_ALARM_DURATION_SEC;
    const startMs = new Date(session.dateTime).getTime();
    const elapsedSec = Math.max(0, Math.floor((Date.now() - startMs) / 1000));
    return Math.max(1, TRAINING_ALARM_DURATION_SEC - elapsedSec);
  });
  const [submitting, setSubmitting] = useState<TrainingAttendanceStatus | null>(null);

  useEffect(() => {
    startTrainingAlarm();
    return () => {
      stopTrainingAlarm();
    };
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          stopTrainingAlarm();
          onAutoTimeout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [onAutoTimeout]);

  const handleChoose = async (status: TrainingAttendanceStatus) => {
    if (submitting) return;
    setSubmitting(status);
    stopTrainingAlarm();
    try {
      await onRespond(status);
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#060D1F]/95 p-4 backdrop-blur-md"
      onClick={() => unlockAlarmAudio()}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="kkfc-alarm-title"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-[#EF4444] bg-[#0B152D] p-6 text-center shadow-[0_0_60px_rgba(239,68,68,0.4)]">
        {/* Top pulsing accent bar */}
        <div className="absolute inset-x-0 top-0 h-1.5 animate-pulse bg-gradient-to-r from-[#EF4444] via-[#A855F7] to-[#EF4444]" />

        <div className="mx-auto flex h-20 w-20 animate-bounce items-center justify-center rounded-full border-2 border-[#EF4444]/60 bg-[#EF4444]/20 text-[#FCA5A5]">
          <AlarmClock className="h-10 w-10" />
        </div>

        <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#A855F7]/40 bg-[#A855F7]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#E9D5FF]">
          <Volume2 className="h-3.5 w-3.5 animate-pulse" />
          {isTestMode ? 'Test Alarm Preview' : 'Training Time Alarm'}
        </p>

        <h2
          id="kkfc-alarm-title"
          className="font-display mt-3 text-4xl font-extrabold tracking-wide text-white"
        >
          TRAINING TIME!
        </h2>

        <div className="mt-3 rounded-2xl border border-[#18284B] bg-[#060D1F] p-4 text-left text-xs text-[#CBD5E1] space-y-1.5">
          <div className="flex flex-wrap items-center gap-3 font-semibold text-white tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#C084FC]" />
              {formatMatchDate(session.dateTime)} · {formatMatchTime(session.dateTime)}
            </span>
          </div>
          <p className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C084FC]" />
            {session.venue}
          </p>
          {session.focus && <p className="text-[#94A3B8]">{session.focus}</p>}
        </div>

        <div className="mt-4">
          <p className="font-mono text-3xl font-extrabold tracking-widest text-[#FCA5A5] tabular-nums">
            {formatCountdown(remainingSec)}
          </p>
          <p className="mt-1 text-xs font-medium text-[#CBD5E1]">
            Alarm off korte hole <strong className="text-white">IN</strong> ba{' '}
            <strong className="text-[#FCA5A5]">OUT</strong> button-e click koro
          </p>
        </div>

        {/* ONLY way to stop the alarm: IN or OUT */}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={Boolean(submitting)}
            onClick={(e) => {
              e.stopPropagation();
              void handleChoose('in');
            }}
            className="flex items-center justify-center gap-2 rounded-2xl bg-white py-4 text-base font-extrabold text-[#060D1F] shadow-lg transition-transform active:scale-95 hover:bg-[#E2E8F0] disabled:opacity-60"
          >
            <Check className="h-5 w-5" />
            {submitting === 'in' ? 'Saving...' : 'IN'}
          </button>

          <button
            type="button"
            disabled={Boolean(submitting)}
            onClick={(e) => {
              e.stopPropagation();
              void handleChoose('out');
            }}
            className="flex items-center justify-center gap-2 rounded-2xl bg-[#C42838] py-4 text-base font-extrabold text-white shadow-lg transition-transform active:scale-95 hover:bg-[#DC3545] disabled:opacity-60"
          >
            <X className="h-5 w-5" />
            {submitting === 'out' ? 'Saving...' : 'OUT'}
          </button>
        </div>
      </div>
    </div>
  );
};
