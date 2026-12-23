import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  MoreVertical,
  Share,
  X,
} from 'lucide-react';
import { CLUB_NAME } from '../types';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { ClubCrest } from './ClubCrest';

interface PWAInstallButtonProps {
  variant?: 'sidebar';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = () => {
  const { isInstallable, isInstalled, isIOS, isAndroid, isInAppBrowser, install } = usePWAInstall();
  const [installState, setInstallState] = useState<'idle' | 'installing' | 'done'>('idle');
  const [guideOpen, setGuideOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (installState === 'installing') return;

    if (isInstallable) {
      setInstallState('installing');
      const accepted = await install();
      if (accepted) {
        setInstallState('done');
      } else {
        setInstallState('idle');
      }
      return;
    }

    setGuideOpen(true);
  };

  const handleOpenInPhoneBrowser = () => {
    const cleanHost = window.location.host + window.location.pathname + window.location.search;
    const intentUrl = `intent://${cleanHost}#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`;
    window.location.href = intentUrl;
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <button
        type="button"
        disabled={installState === 'installing' || installState === 'done'}
        onClick={() => void handleClick()}
        className={`flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
          installState === 'done'
            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
            : 'bg-white text-[#060D1F] hover:bg-[#E2E8F0]'
        }`}
      >
        {installState === 'installing' ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#9333EA]" />
            Installing...
          </>
        ) : installState === 'done' ? (
          <>
            <CheckCircle2 className="h-3.5 w-3.5" />
            Installed!
          </>
        ) : (
          <>
            <Download className="h-3.5 w-3.5" />
            Install App
          </>
        )}
      </button>

      {guideOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setGuideOpen(false)}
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
                  <p className="text-[11px] text-[#C084FC]">
                    Auto-updates whenever admin publishes
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="text-[#94A3B8] hover:text-white"
                aria-label="Close install guide"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isInAppBrowser ? (
              <div className="mt-4 space-y-3 text-xs leading-relaxed text-[#CBD5E1]">
                <p className="rounded-lg border border-[#A855F7]/35 bg-[#A855F7]/10 px-3 py-2 text-[#E9D5FF]">
                  Instagram / Messenger blocks app install inside its popup. Open in your phone
                  browser to install in 1 click.
                </p>

                {isAndroid && (
                  <button
                    type="button"
                    onClick={handleOpenInPhoneBrowser}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-white py-2.5 text-xs font-bold text-[#060D1F] hover:bg-[#E2E8F0]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open in Phone Browser (1 Click)
                  </button>
                )}

                <div className="space-y-2">
                  <p className="flex items-center gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#A855F7]/25 text-[10px] font-bold text-[#E9D5FF]">
                      1
                    </span>
                    <span>
                      Or tap <MoreVertical className="inline h-3.5 w-3.5 text-white" /> (top right)
                      → <strong>Open in Browser</strong>.
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#A855F7]/25 text-[10px] font-bold text-[#E9D5FF]">
                      2
                    </span>
                    <span>
                      Tap menu (<strong>≡</strong>) → <strong>Install App</strong> /{' '}
                      <strong>Add to Home screen</strong>.
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#1E315C] bg-[#060D1F] py-2 text-xs font-semibold text-white hover:border-[#A855F7]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Link Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#C084FC]" />
                      Copy App Link
                    </>
                  )}
                </button>
              </div>
            ) : isIOS ? (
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
            ) : (
              <div className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#CBD5E1]">
                <p className="text-[#E9D5FF]">
                  Works with <strong>Samsung Internet, Edge, Brave, Opera, or any phone browser</strong>:
                </p>
                <p className="flex items-start gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-[#060D1F]">
                    1
                  </span>
                  <span>
                    Tap the browser <strong>menu</strong> (
                    <MoreVertical className="inline h-3.5 w-3.5 text-[#C084FC]" /> or{' '}
                    <strong>≡</strong>).
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-[#060D1F]">
                    2
                  </span>
                  <span>
                    Tap <strong>Add to Home screen</strong> / <strong>Install app</strong> →{' '}
                    <strong>Add</strong>.
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#1E315C] bg-[#060D1F] py-2 text-xs font-semibold text-white hover:border-[#A855F7]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Link Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#C084FC]" />
                      Copy App Link
                    </>
                  )}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="mt-4 w-full rounded-lg border border-[#1E315C] bg-[#060D1F] py-2 text-xs font-semibold text-[#CBD5E1] hover:text-white"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};
