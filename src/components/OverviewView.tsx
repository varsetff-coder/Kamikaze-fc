import React, { useRef, useState } from 'react';
import {
  Banknote,
  BarChart3,
  BookOpen,
  CalendarDays,
  ChevronRight,
  ImagePlus,
  LayoutGrid,
  MapPin,
  MessageSquareLock,
  MessagesSquare,
  RotateCcw,
  Users,
  Video,
} from 'lucide-react';
import {
  CLUB_CODE,
  CLUB_NAME,
  ClubNewsItem,
  ClubState,
  MemberProfile,
  NavTab,
  RsvpStatus,
  STADIUM_HERO_PATH,
} from '../types';
import { compressImageFile, formatMatchDate, formatMatchTime } from '../utils/storage';
import { NewsSection } from './NewsSection';

interface OverviewViewProps {
  currentUser: MemberProfile;
  isManager: boolean;
  state: ClubState;
  groupMessageCount: number;
  unreadGroupCount: number;
  trainingSessionCount: number;
  myPendingFineAmount: number;
  bannerUrl?: string;
  news: ClubNewsItem[];
  onSaveBanner: (imageUrl: string) => Promise<void>;
  onResetBanner: () => Promise<void>;
  onAddNews: (payload: { title: string; summary: string; imageUrl: string }) => Promise<void>;
  onUpdateNews: (
    newsId: string,
    payload: { title: string; summary: string; imageUrl: string }
  ) => Promise<void>;
  onDeleteNews: (newsId: string) => Promise<void>;
  onNavigate: (tab: NavTab) => void;
  onRsvp: (matchId: string, status: RsvpStatus) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  currentUser,
  isManager,
  state,
  groupMessageCount,
  unreadGroupCount,
  trainingSessionCount,
  myPendingFineAmount,
  bannerUrl,
  news,
  onSaveBanner,
  onResetBanner,
  onAddNews,
  onUpdateNews,
  onDeleteNews,
  onNavigate,
  onRsvp,
}) => {
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const [bannerBusy, setBannerBusy] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const handleBannerSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setBannerError('Please select an image file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setBannerError('Image must be under 10 MB.');
      return;
    }
    setBannerError(null);
    setBannerBusy(true);
    try {
      let compressed = await compressImageFile(file, 1100, 0.72);
      if (compressed.length > 340000) {
        compressed = await compressImageFile(file, 850, 0.62);
      }
      if (compressed.length > 340000) {
        compressed = await compressImageFile(file, 680, 0.55);
      }
      await onSaveBanner(compressed);
    } catch {
      setBannerError('Could not update banner. Try a smaller image.');
    } finally {
      setBannerBusy(false);
    }
  };

  const activeBanner = bannerUrl || STADIUM_HERO_PATH;
  const upcomingMatches = [...state.matches]
    .filter((m) => new Date(m.dateTime).getTime() >= Date.now() - 2 * 60 * 60 * 1000)
    .sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());
  const nextMatch = upcomingMatches[0] || state.matches[0];
  const myRsvp = nextMatch ? nextMatch.rsvps[currentUser.id]?.status : undefined;
  const goingCount = nextMatch
    ? Object.values(nextMatch.rsvps).filter((r) => r.status === 'going').length
    : 0;
  const pendingCount = state.members.filter(
    (m) => m.role === 'player' && m.status === 'pending'
  ).length;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* 0. Team Banner with soft blurred bottom fade */}
      <section className="relative overflow-hidden rounded-2xl border border-[#18284B] bg-[#0B152D]">
        <div className="relative h-44 w-full sm:h-56">
          <img
            src={activeBanner}
            alt={`${CLUB_NAME} team banner`}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />

          {/* Subtle blurred haze along the bottom edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 backdrop-blur-[3px] [mask-image:linear-gradient(to_top,black_25%,transparent_100%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#060D1F] via-[#060D1F]/65 to-transparent"
          />

          {/* Admin banner controls */}
          {isManager && (
            <div className="absolute right-3 top-3 flex items-center gap-2">
              <input
                ref={bannerInputRef}
                type="file"
                accept="image/*"
                onChange={handleBannerSelect}
                className="hidden"
              />
              {bannerUrl && (
                <button
                  type="button"
                  disabled={bannerBusy}
                  onClick={async () => {
                    setBannerBusy(true);
                    setBannerError(null);
                    try {
                      await onResetBanner();
                    } finally {
                      setBannerBusy(false);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#1E315C] bg-[#060D1F]/80 px-2.5 py-1.5 text-[11px] font-medium text-[#CBD5E1] backdrop-blur-md hover:border-[#C42838] hover:text-[#FCA5A5] disabled:opacity-60"
                  aria-label="Reset team banner"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              )}
              <button
                type="button"
                disabled={bannerBusy}
                onClick={() => bannerInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#A855F7]/50 bg-[#060D1F]/80 px-3 py-1.5 text-[11px] font-semibold text-[#C084FC] backdrop-blur-md hover:bg-[#0B152D] disabled:opacity-60"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                {bannerBusy ? 'Saving...' : 'Change Banner'}
              </button>
            </div>
          )}

          {/* Club title resting over the soft bottom fade */}
          <div className="absolute inset-x-0 bottom-0 px-5 pb-4">
            <h1 className="font-display text-3xl font-extrabold leading-none tracking-wide text-[#F8FAFC] sm:text-4xl">
              {CLUB_NAME}
            </h1>
            <p className="mt-1 text-[11px] font-semibold tracking-widest text-[#C084FC]">
              {CLUB_CODE}
            </p>
          </div>
        </div>
        {bannerError && (
          <p className="border-t border-[#C42838]/30 bg-[#C42838]/10 px-4 py-2 text-xs text-[#FCA5A5]">
            {bannerError}
          </p>
        )}
      </section>

      {/* 1. New Match Details */}
      <section className="rounded-2xl border border-[#A855F7]/40 bg-[#0B152D] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#C084FC]">
            <CalendarDays className="h-4 w-4" />
            <span>New Match Details</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('matches')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#CBD5E1] hover:text-[#C084FC]"
          >
            Open <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {nextMatch ? (
          <div className="mt-3 space-y-3">
            <div>
              <h2 className="font-display text-3xl font-bold text-[#F8FAFC]">
                vs {nextMatch.opponent}
              </h2>
              <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#CBD5E1] tabular-nums">
                <span>
                  {formatMatchDate(nextMatch.dateTime)} · {formatMatchTime(nextMatch.dateTime)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-[#C084FC]" />
                  {nextMatch.venue}
                </span>
                <span className="text-[#C084FC]">{goingCount} Going</span>
              </p>
            </div>

            {!isManager && (
              <div className="grid grid-cols-3 gap-2 pt-1">
                {(['going', 'maybe', 'out'] as RsvpStatus[]).map((status) => {
                  const active = myRsvp === status;
                  const label = status === 'going' ? 'Going' : status === 'maybe' ? 'Maybe' : 'Out';
                  const activeCls =
                    status === 'going'
                      ? 'bg-white text-[#060D1F] border-[#A855F7]'
                      : status === 'maybe'
                      ? 'bg-[#182B54] text-[#F1F5F9] border-[#38BDF8]/50'
                      : 'bg-[#C42838] text-white border-[#C42838]';
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => onRsvp(nextMatch.id, status)}
                      className={`rounded-lg border py-2 text-xs font-semibold transition-colors ${
                        active
                          ? activeCls
                          : 'border-[#1E315C] bg-[#060D1F] text-[#CBD5E1] hover:border-[#2B4680]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <p className="mt-3 text-sm text-[#94A3B8]">No upcoming match.</p>
        )}
      </section>

      {/* 2. Club Group Chat */}
      <button
        type="button"
        onClick={() => onNavigate('group-chat')}
        className="flex w-full items-center justify-between rounded-2xl border border-[#18284B] bg-[#0B152D] p-5 text-left transition-colors hover:border-[#A855F7]"
      >
        <div className="flex items-center gap-4">
          <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-[#101E3D] text-[#C084FC]">
            <MessagesSquare className="h-5 w-5" />
            {unreadGroupCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#EF4444] px-1 font-mono text-[10px] font-bold text-white shadow tabular-nums">
                {unreadGroupCount > 9 ? '9+' : unreadGroupCount}
              </span>
            )}
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-white">Club Group Chat</h2>
            <p className="text-xs text-[#94A3B8] tabular-nums">
              {unreadGroupCount > 0
                ? `${unreadGroupCount > 9 ? '9+' : unreadGroupCount} new messages`
                : `${groupMessageCount} messages`}
            </p>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-[#64748B]" />
      </button>

      {/* 3. Formation */}
      <button
        type="button"
        onClick={() => onNavigate('tactics')}
        className="flex w-full items-center justify-between rounded-2xl border border-[#18284B] bg-[#0B152D] p-5 text-left transition-colors hover:border-[#A855F7]"
      >
        <div className="flex items-center gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101E3D] text-[#C084FC]">
            <LayoutGrid className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-white">Formation</h2>
            <p className="text-xs text-[#94A3B8] tabular-nums">
              {state.formation.activeFormation} ·{' '}
              {state.formation.slots.filter((s) => s.playerId).length} assigned
            </p>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-[#64748B]" />
      </button>

      {/* 4. Training (Schedule + Videos) */}
      <button
        type="button"
        onClick={() => onNavigate('training')}
        className="flex w-full items-center justify-between rounded-2xl border border-[#18284B] bg-[#0B152D] p-5 text-left transition-colors hover:border-[#A855F7]"
      >
        <div className="flex items-center gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101E3D] text-[#C084FC]">
            <Video className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-white">Training</h2>
            <p className="text-xs text-[#94A3B8] tabular-nums">
              {trainingSessionCount} dates · {state.trainingVideos.length} videos
            </p>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-[#64748B]" />
      </button>

      {/* 5. Player Stats */}
      <button
        type="button"
        onClick={() => onNavigate('player-stats')}
        className="flex w-full items-center justify-between rounded-2xl border border-[#18284B] bg-[#0B152D] p-5 text-left transition-colors hover:border-[#A855F7]"
      >
        <div className="flex items-center gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101E3D] text-[#C084FC]">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-white">Player Stats</h2>
            <p className="text-xs text-[#94A3B8]">
              Goals, assists, Best Player & ratings
            </p>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-[#64748B]" />
      </button>

      {/* 6. Fines (visible prominently so every player checks their pending Taka fine) */}
      <button
        type="button"
        onClick={() => onNavigate('fines')}
        className={`flex w-full items-center justify-between rounded-2xl border bg-[#0B152D] p-5 text-left transition-colors ${
          myPendingFineAmount > 0
            ? 'border-[#EF4444]/60 hover:border-[#EF4444]'
            : 'border-[#18284B] hover:border-[#A855F7]'
        }`}
      >
        <div className="flex items-center gap-4">
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-xl bg-[#101E3D] ${
              myPendingFineAmount > 0 ? 'text-[#FCA5A5]' : 'text-[#C084FC]'
            }`}
          >
            <Banknote className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              {isManager ? 'Player Fines' : 'My Fines'}
            </h2>
            <p
              className={`text-xs tabular-nums ${
                myPendingFineAmount > 0 ? 'font-semibold text-[#FCA5A5]' : 'text-[#94A3B8]'
              }`}
            >
              {isManager
                ? myPendingFineAmount > 0
                  ? `৳${myPendingFineAmount.toLocaleString()} total pending`
                  : 'Manage club fines & reasons'
                : myPendingFineAmount > 0
                ? `Pending fine: ৳${myPendingFineAmount.toLocaleString()} — tap to see reason`
                : 'No pending fines'}
            </p>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-[#64748B]" />
      </button>

      {/* Secondary compact row */}
      <div className="grid grid-cols-3 gap-3 pt-2">
        <button
          type="button"
          onClick={() => onNavigate('squad')}
          className="flex flex-col items-center gap-1.5 rounded-xl border border-[#18284B] bg-[#0B152D] py-4 text-xs font-medium text-[#CBD5E1] hover:border-[#2B4680]"
        >
          <Users className="h-4 w-4 text-[#C084FC]" />
          <span>Squad</span>
          {isManager && pendingCount > 0 && (
            <span className="font-mono text-[10px] font-bold text-[#EE5C6A] tabular-nums">
              {pendingCount} pending
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onNavigate('rules')}
          className="flex flex-col items-center gap-1.5 rounded-xl border border-[#18284B] bg-[#0B152D] py-4 text-xs font-medium text-[#CBD5E1] hover:border-[#2B4680]"
        >
          <BookOpen className="h-4 w-4 text-[#C084FC]" />
          <span>Rules</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('chat')}
          className="flex flex-col items-center gap-1.5 rounded-xl border border-[#18284B] bg-[#0B152D] py-4 text-xs font-medium text-[#CBD5E1] hover:border-[#2B4680]"
        >
          <MessageSquareLock className="h-4 w-4 text-[#C084FC]" />
          <span>Manager Chat</span>
        </button>
      </div>

      {/* 5. Kamikaze Football Club News Banners (below all details) */}
      <NewsSection
        isManager={isManager}
        news={news}
        onAddNews={onAddNews}
        onUpdateNews={onUpdateNews}
        onDeleteNews={onDeleteNews}
      />
    </div>
  );
};
