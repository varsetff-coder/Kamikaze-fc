import React, { useMemo, useState } from 'react';
import {
  AlarmClock,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  MapPin,
  Pencil,
  Play,
  Plus,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import {
  MemberProfile,
  TrainingAttendanceStatus,
  TrainingCategory,
  TrainingSession,
  TrainingVideo,
} from '../types';
import {
  formatMatchDate,
  formatMatchTime,
  getYouTubeEmbedUrl,
  isValidHttpUrl,
} from '../utils/storage';

interface TrainingViewProps {
  currentUser: MemberProfile;
  isManager: boolean;
  members: MemberProfile[];
  sessions: TrainingSession[];
  videos: TrainingVideo[];
  onAddSession: (payload: { dateTime: string; venue: string; focus: string }) => Promise<void>;
  onUpdateSession: (
    sessionId: string,
    payload: { dateTime: string; venue: string; focus: string }
  ) => Promise<void>;
  onDeleteSession: (sessionId: string) => Promise<void>;
  onTrainingRsvp: (sessionId: string, status: TrainingAttendanceStatus) => Promise<void>;
  onTestAlarm?: (session: TrainingSession) => void;
  onAddVideo: (payload: Omit<TrainingVideo, 'id' | 'addedAt'>) => void;
  onUpdateVideo: (videoId: string, payload: Omit<TrainingVideo, 'id' | 'addedAt'>) => void;
  onDeleteVideo: (videoId: string) => void;
}

const CATEGORIES: Array<'All' | TrainingCategory> = [
  'All',
  'Tactics',
  'Fitness',
  'Finishing',
  'Defense',
  'Goalkeeping',
];

function toDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export const TrainingView: React.FC<TrainingViewProps> = ({
  currentUser,
  isManager,
  members,
  sessions,
  videos,
  onAddSession,
  onUpdateSession,
  onDeleteSession,
  onTrainingRsvp,
  onTestAlarm,
  onAddVideo,
  onUpdateVideo,
  onDeleteVideo,
}) => {
  // --- Training Sessions state ---
  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [sessionDateTime, setSessionDateTime] = useState('');
  const [sessionVenue, setSessionVenue] = useState('');
  const [sessionFocus, setSessionFocus] = useState('');
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [sessionSaving, setSessionSaving] = useState(false);
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);

  // --- Videos state ---
  const [filter, setFilter] = useState<'All' | TrainingCategory>('All');
  const [activeVideo, setActiveVideo] = useState<TrainingVideo | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState<TrainingCategory>('Tactics');
  const [duration, setDuration] = useState('08:00');
  const [coachNote, setCoachNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const sortedSessions = useMemo(
    () =>
      [...sessions].sort(
        (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()
      ),
    [sessions]
  );

  const filtered = useMemo(
    () => (filter === 'All' ? videos : videos.filter((v) => v.category === filter)),
    [videos, filter]
  );

  const openAddSession = () => {
    setEditingSessionId(null);
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    tomorrow.setHours(17, 0, 0, 0);
    setSessionDateTime(toDateTimeLocal(tomorrow.toISOString()));
    setSessionVenue('');
    setSessionFocus('');
    setSessionError(null);
    setSessionModalOpen(true);
  };

  const openEditSession = (session: TrainingSession) => {
    setEditingSessionId(session.id);
    setSessionDateTime(toDateTimeLocal(session.dateTime));
    setSessionVenue(session.venue);
    setSessionFocus(session.focus);
    setSessionError(null);
    setSessionModalOpen(true);
  };

  const handleSessionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionDateTime) {
      setSessionError('Select training date and time.');
      return;
    }
    if (!sessionVenue.trim()) {
      setSessionError('Enter venue.');
      return;
    }
    const iso = new Date(sessionDateTime).toISOString();
    const payload = {
      dateTime: iso,
      venue: sessionVenue.trim().slice(0, 140),
      focus: sessionFocus.trim().slice(0, 300),
    };
    setSessionSaving(true);
    setSessionError(null);
    try {
      if (editingSessionId) {
        await onUpdateSession(editingSessionId, payload);
      } else {
        await onAddSession(payload);
      }
      setSessionModalOpen(false);
    } catch {
      setSessionError('Could not save training session.');
    } finally {
      setSessionSaving(false);
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setTitle('');
    setUrl('');
    setCategory('Tactics');
    setDuration('08:00');
    setCoachNote('');
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (video: TrainingVideo) => {
    setEditingId(video.id);
    setTitle(video.title);
    setUrl(video.url);
    setCategory(video.category);
    setDuration(video.duration);
    setCoachNote(video.coachNote);
    setError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Enter a title.');
      return;
    }
    if (!isValidHttpUrl(url)) {
      setError('Enter a valid video URL.');
      return;
    }
    const payload = {
      title: title.trim(),
      url: url.trim(),
      category,
      duration: duration.trim() || '—',
      coachNote: coachNote.trim(),
    };
    if (editingId) {
      onUpdateVideo(editingId, payload);
    } else {
      onAddVideo(payload);
    }
    setModalOpen(false);
  };

  const activeEmbed = activeVideo ? getYouTubeEmbedUrl(activeVideo.url) : null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wide text-white sm:text-4xl">
            Training
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Training schedule, IN / OUT attendance, and drill videos.
          </p>
        </div>

        {isManager && (
          <div className="flex flex-wrap items-center gap-2">
            {onTestAlarm && sortedSessions.length > 0 && (
              <button
                type="button"
                onClick={() => onTestAlarm(sortedSessions[0])}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/50 bg-[#EF4444]/15 px-3 py-2 text-xs font-semibold text-[#FCA5A5] hover:bg-[#EF4444]/25 whitespace-nowrap"
              >
                <AlarmClock className="h-4 w-4" />
                Test Alarm
              </button>
            )}
            <button
              type="button"
              onClick={openAddSession}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#A855F7] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#9333EA] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Add Date
            </button>
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-[#060D1F] hover:bg-[#E2E8F0] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Add Video
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-[#A855F7]/30 bg-[#A855F7]/10 px-4 py-2.5 text-xs text-[#E9D5FF]">
        <AlarmClock className="h-4 w-4 shrink-0 text-[#C084FC]" />
        <span>
          Training time hole shobar phone-e <strong>7 minute er alarm</strong> bajbe — off korte{' '}
          <strong>IN</strong> ba <strong>OUT</strong> button-e click korte hobe.
        </span>
      </div>

      {/* SECTION 1: Training Dates & IN / OUT Attendance */}
      <section className="space-y-3">
        <h2 className="inline-flex items-center gap-2 font-display text-2xl font-bold text-white">
          <CalendarDays className="h-5 w-5 text-[#C084FC]" />
          Training Schedule
        </h2>

        {sortedSessions.length === 0 ? (
          <div className="rounded-xl border border-[#18284B] bg-[#0B152D] p-6 text-center text-sm text-[#94A3B8]">
            No training dates scheduled yet.
          </div>
        ) : (
          <div className="space-y-3">
            {sortedSessions.map((session) => {
              const myStatus = session.rsvps[currentUser.id]?.status;
              const approvedPlayers = members.filter(
                (m) => m.role === 'player' && m.status === 'approved'
              );
              const inPlayers = Object.entries(session.rsvps)
                .filter(([, r]) => r.status === 'in')
                .map(([uid]) => members.find((m) => m.id === uid))
                .filter((m): m is MemberProfile => Boolean(m));
              const outPlayers = Object.entries(session.rsvps)
                .filter(([, r]) => r.status === 'out')
                .map(([uid]) => members.find((m) => m.id === uid))
                .filter((m): m is MemberProfile => Boolean(m));
              const respondedIds = new Set(Object.keys(session.rsvps));
              const noReplyPlayers = approvedPlayers.filter((m) => !respondedIds.has(m.id));
              const expanded = isManager ? expandedSessionId !== `closed:${session.id}` : expandedSessionId === session.id;

              return (
                <article
                  key={session.id}
                  className="rounded-2xl border border-[#A855F7]/35 bg-[#0B152D] p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-3 text-sm font-semibold text-white tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="h-4 w-4 text-[#C084FC]" />
                          {formatMatchDate(session.dateTime)}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[#C084FC]">
                          <Clock className="h-4 w-4" />
                          {formatMatchTime(session.dateTime)}
                        </span>
                      </div>
                      <p className="inline-flex items-center gap-1.5 text-sm text-[#CBD5E1]">
                        <MapPin className="h-4 w-4 shrink-0 text-[#C084FC]" />
                        {session.venue}
                      </p>
                      {session.focus && (
                        <p className="text-xs text-[#94A3B8]">{session.focus}</p>
                      )}
                    </div>

                    {isManager && (
                      <div className="flex items-center gap-2 self-start">
                        <button
                          type="button"
                          onClick={() => openEditSession(session)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#1E315C] px-2.5 py-1 text-xs text-[#CBD5E1] hover:border-[#A855F7] hover:text-white"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteSession(session.id)}
                          className="rounded-lg border border-[#1E315C] p-1.5 text-[#94A3B8] hover:border-[#C42838] hover:text-[#FCA5A5]"
                          aria-label="Delete training session"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* IN / OUT buttons + summary */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#18284B] pt-3.5">
                    {!isManager ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void onTrainingRsvp(session.id, 'in')}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-5 py-2 text-xs font-bold transition-colors ${
                            myStatus === 'in'
                              ? 'border-white bg-white text-[#060D1F]'
                              : 'border-[#1E315C] bg-[#060D1F] text-[#CBD5E1] hover:border-[#A855F7]'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                          IN
                        </button>
                        <button
                          type="button"
                          onClick={() => void onTrainingRsvp(session.id, 'out')}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-5 py-2 text-xs font-bold transition-colors ${
                            myStatus === 'out'
                              ? 'border-[#C42838] bg-[#C42838] text-white'
                              : 'border-[#1E315C] bg-[#060D1F] text-[#CBD5E1] hover:border-[#C42838]'
                          }`}
                        >
                          <X className="h-3.5 w-3.5" />
                          OUT
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs font-medium text-[#94A3B8]">Attendance Summary</span>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSessionId((prev) => {
                          if (isManager) {
                            return prev === `closed:${session.id}` ? null : `closed:${session.id}`;
                          }
                          return prev === session.id ? null : session.id;
                        })
                      }
                      className="inline-flex items-center gap-2 text-xs font-semibold tabular-nums"
                    >
                      <span className="text-white">{inPlayers.length} IN</span>
                      <span className="text-[#64748B]">·</span>
                      <span className="text-[#FCA5A5]">{outPlayers.length} OUT</span>
                      {noReplyPlayers.length > 0 && isManager && (
                        <>
                          <span className="text-[#64748B]">·</span>
                          <span className="text-[#94A3B8]">{noReplyPlayers.length} Waiting</span>
                        </>
                      )}
                      {expanded ? (
                        <ChevronUp className="h-3.5 w-3.5 text-[#C084FC]" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-[#C084FC]" />
                      )}
                    </button>
                  </div>

                  {expanded && (
                    <div className="mt-3 grid grid-cols-1 gap-3 rounded-xl border border-[#18284B] bg-[#060D1F] p-3.5 text-xs sm:grid-cols-2 lg:grid-cols-3">
                      <div>
                        <p className="font-bold text-white">IN ({inPlayers.length})</p>
                        {inPlayers.length > 0 ? (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {inPlayers.map((p) => (
                              <span
                                key={p.id}
                                className="inline-flex items-center gap-1 rounded-md border border-white/25 bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white"
                              >
                                <Check className="h-3 w-3" />
                                {p.name}
                                {p.jerseyNumber > 0 ? ` #${p.jerseyNumber}` : ''}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-1.5 text-[#64748B]">No players marked IN yet.</p>
                        )}
                      </div>

                      <div>
                        <p className="font-bold text-[#FCA5A5]">OUT ({outPlayers.length})</p>
                        {outPlayers.length > 0 ? (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {outPlayers.map((p) => (
                              <span
                                key={p.id}
                                className="inline-flex items-center gap-1 rounded-md border border-[#C42838]/40 bg-[#C42838]/15 px-2 py-0.5 text-[11px] font-medium text-[#FCA5A5]"
                              >
                                <X className="h-3 w-3" />
                                {p.name}
                                {p.jerseyNumber > 0 ? ` #${p.jerseyNumber}` : ''}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-1.5 text-[#64748B]">No players marked OUT yet.</p>
                        )}
                      </div>

                      {isManager && (
                        <div>
                          <p className="font-bold text-[#94A3B8]">
                            No Response ({noReplyPlayers.length})
                          </p>
                          {noReplyPlayers.length > 0 ? (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {noReplyPlayers.map((p) => (
                                <span
                                  key={p.id}
                                  className="inline-flex items-center rounded-md border border-[#1E315C] bg-[#0B152D] px-2 py-0.5 text-[11px] text-[#94A3B8]"
                                >
                                  {p.name}
                                  {p.jerseyNumber > 0 ? ` #${p.jerseyNumber}` : ''}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="mt-1.5 text-emerald-300">Everyone responded!</p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION 2: Training Videos */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="inline-flex items-center gap-2 font-display text-2xl font-bold text-white">
            <Video className="h-5 w-5 text-[#C084FC]" />
            Training Videos
          </h2>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#18284B] bg-[#0B152D] p-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === cat
                  ? 'bg-[#A855F7] text-white'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl border border-[#18284B] bg-[#0B152D] p-10 text-center text-sm text-[#94A3B8]">
            No videos in this category.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((video) => {
              const isYouTube = Boolean(getYouTubeEmbedUrl(video.url));
              const accent =
                video.category === 'Fitness'
                  ? 'from-[#2E1065] via-[#0B1E30] to-[#060D1F]'
                  : video.category === 'Finishing'
                  ? 'from-[#4C1D95] via-[#171832] to-[#060D1F]'
                  : 'from-[#182B54] via-[#1E1B4B] to-[#060D1F]';

              return (
                <article
                  key={video.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-[#18284B] bg-[#0B152D]"
                >
                  <button
                    type="button"
                    onClick={() =>
                      isYouTube
                        ? setActiveVideo(video)
                        : window.open(video.url, '_blank', 'noopener,noreferrer')
                    }
                    className={`group relative flex h-40 w-full items-center justify-center bg-gradient-to-br ${accent}`}
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#060D1F] shadow-lg transition-transform group-hover:scale-105">
                      {isYouTube ? (
                        <Play className="ml-0.5 h-5 w-5 fill-current" />
                      ) : (
                        <ExternalLink className="h-5 w-5" />
                      )}
                    </div>
                  </button>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <p className="text-xs text-[#C084FC] tabular-nums">
                        {video.category} · {video.duration}
                      </p>
                      <h3 className="mt-1 text-base font-semibold text-white">{video.title}</h3>
                      {video.coachNote && (
                        <p className="mt-1.5 line-clamp-2 text-xs text-[#94A3B8]">
                          {video.coachNote}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#18284B] pt-3 text-xs">
                      <a
                        href={video.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#CBD5E1] hover:text-white"
                      >
                        <Video className="h-3.5 w-3.5" />
                        Open
                      </a>
                      {isManager && (
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openEdit(video)}
                            className="inline-flex items-center gap-1 text-[#C084FC] hover:underline"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteVideo(video.id)}
                            className="inline-flex items-center gap-1 text-[#94A3B8] hover:text-[#EE5C6A]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Training Session Modal */}
      {isManager && sessionModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setSessionModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#A855F7]/40 bg-[#0B152D] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#18284B] pb-3">
              <h2 className="font-display text-2xl font-bold text-white">
                {editingSessionId ? 'Edit Training Date' : 'Add Training Date'}
              </h2>
              <button
                type="button"
                onClick={() => setSessionModalOpen(false)}
                className="text-[#94A3B8] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSessionSubmit} className="mt-4 space-y-3.5">
              <label className="block">
                <span className="mb-1 block text-xs text-[#CBD5E1]">Date & Time</span>
                <input
                  type="datetime-local"
                  value={sessionDateTime}
                  onChange={(e) => setSessionDateTime(e.target.value)}
                  required
                  className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-white focus:border-[#A855F7] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs text-[#CBD5E1]">Venue</span>
                <input
                  type="text"
                  value={sessionVenue}
                  onChange={(e) => setSessionVenue(e.target.value)}
                  required
                  maxLength={140}
                  placeholder="e.g. Central Ground Pitch 1"
                  className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-white focus:border-[#A855F7] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs text-[#CBD5E1]">Focus / Note (Optional)</span>
                <textarea
                  value={sessionFocus}
                  onChange={(e) => setSessionFocus(e.target.value)}
                  rows={2}
                  maxLength={300}
                  placeholder="e.g. Passing drills, stamina & small-sided match"
                  className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-white focus:border-[#A855F7] focus:outline-none"
                />
              </label>

              {sessionError && <p className="text-xs text-[#FCA5A5]">{sessionError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSessionModalOpen(false)}
                  className="rounded-lg border border-[#1E315C] px-4 py-2 text-sm text-[#CBD5E1]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sessionSaving}
                  className="rounded-lg bg-white px-5 py-2 text-sm font-semibold text-[#060D1F] hover:bg-[#E2E8F0] disabled:opacity-60"
                >
                  {sessionSaving ? 'Saving...' : 'Save Date'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Video Player Modal */}
      {activeVideo && activeEmbed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-[#1E315C] bg-[#0B152D] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#18284B] px-5 py-3.5">
              <h2 className="truncate font-display text-xl font-bold text-white">
                {activeVideo.title}
              </h2>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="text-[#94A3B8] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="aspect-video w-full bg-black">
              <iframe
                src={activeEmbed}
                title={activeVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          </div>
        </div>
      )}

      {/* Video Add/Edit Modal */}
      {isManager && modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#A855F7]/40 bg-[#0B152D] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#18284B] pb-3">
              <h2 className="font-display text-2xl font-bold text-white">
                {editingId ? 'Edit Video' : 'Add Video'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#94A3B8] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <label className="block">
                <span className="mb-1 block text-xs text-[#CBD5E1]">Title</span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-white focus:border-[#A855F7] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs text-[#CBD5E1]">URL</span>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  required
                  className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-white focus:border-[#A855F7] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-xs text-[#CBD5E1]">Category</span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as TrainingCategory)}
                    className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-white focus:border-[#A855F7] focus:outline-none"
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs text-[#CBD5E1]">Duration</span>
                  <input
                    type="text"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-white tabular-nums focus:border-[#A855F7] focus:outline-none"
                  />
                </label>
              </div>

              <label className="block">
                <span className="mb-1 block text-xs text-[#CBD5E1]">Note</span>
                <textarea
                  value={coachNote}
                  onChange={(e) => setCoachNote(e.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-white focus:border-[#A855F7] focus:outline-none"
                />
              </label>

              {error && <p className="text-xs text-[#FCA5A5]">{error}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-[#1E315C] px-4 py-2 text-sm text-[#CBD5E1]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-white px-5 py-2 text-sm font-semibold text-[#060D1F] hover:bg-[#E2E8F0]"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
