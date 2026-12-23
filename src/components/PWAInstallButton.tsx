import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, Share, X } from 'lucide-react';
import { CLUB_NAME } from '../types';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { ClubCrest } from './ClubCrest';

const ANDROID_APK_URL =
  'https://github.com/varsetff-coder/Kamikaze-fc/releases/latest/download/kamikaze-fc.apk';

interface PWAInstallButtonProps {
  variant?: 'sidebar';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = () => {
  const { isInstalled, isIOS } = usePWAInstall();
  const [isInsideNativeApk, setIsInsideNativeApk] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  useEffect(() => {
    const ua = window.navigator.userAgent || '';
    if (ua.includes('KamikazeFCApp')) {
      setIsInsideNativeApk(true);
    }
  }, []);

  // Hide completely when already running inside the installed APK or standalone PWA
  if (isInstalled || isInsideNativeApk) {
    return null;
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setIosGuideOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[#060D1F] transition-colors hover:bg-[#E2E8F0]"
        >
          <Download className="h-3.5 w-3.5" />
          Install App
        </button>

        {iosGuideOpen && (
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setIosGuideOpen(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl border border-[#A855F7]/40 bg-[#0B152D] p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <ClubCrest size="sm" />
                  <div>
                    <h3 className="font-display text-xl font-bold leading-tight text-white">
                      Install {CLUB_NAME}
                    </h3>
                    <p className="text-[11px] text-[#C084FC]">iPhone / iPad Home Screen</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIosGuideOpen(false)}
                  className="text-[#94A3B8] hover:text-white"
                  aria-label="Close install guide"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#CBD5E1]">
                <p className="flex items-start gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-[#060D1F]">
                    1
                  </span>
                  <span>
                    In <strong>Safari</strong>, tap{' '}
                    <Share className="inline h-3.5 w-3.5 text-[#C084FC]" /> <strong>Share</strong>{' '}
                    at the bottom.
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-[#060D1F]">
                    2
                  </span>
                  <span>
                    Tap <strong>Add to Home Screen</strong> → <strong>Add</strong>.
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIosGuideOpen(false)}
                className="mt-4 w-full rounded-lg bg-white py-2 text-xs font-semibold text-[#060D1F]"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <a
      href={ANDROID_APK_URL}
      download="kamikaze-fc.apk"
      rel="noopener noreferrer"
      onClick={() => {
        setDownloaded(true);
        window.setTimeout(() => setDownloaded(false), 6000);
      }}
      className={`flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
        downloaded
          ? 'border border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
          : 'bg-white text-[#060D1F] hover:bg-[#E2E8F0]'
      }`}
    >
      {downloaded ? (
        <>
          <CheckCircle2 className="h-3.5 w-3.5" />
          APK Downloading...
        </>
      ) : (
        <>
          <Download className="h-3.5 w-3.5" />
          Install App (APK)
        </>
      )}
    </a>
  );
};
