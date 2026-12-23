import React, { useMemo, useRef, useState } from 'react';
import { Award, ImagePlus, Pencil, Search, Star, Target, Trash2, X, Zap } from 'lucide-react';
import { MemberProfile, PlayerStatRecord } from '../types';
import { compressImageFile } from '../utils/storage';
import { Avatar } from './Avatar';

interface PlayerStatsViewProps {
  currentUser: MemberProfile;
  isManager: boolean;
  members: MemberProfile[];
  statsMap: Record<string, PlayerStatRecord>;
  onSavePlayerStat: (
    playerId: string,
    payload: {
      goals: number;
      assists: number;
      motm: number;
      rating: number;
      imageUrl?: string | null;
    }
  ) => Promise<void>;
}

type SortKey = 'rating' | 'goals' | 'assists' | 'motm';

export const PlayerStatsView: React.FC<PlayerStatsViewProps> = ({
  currentUser,
  isManager,
  members,
  statsMap,
  onSavePlayerStat,
}) => {
  const [sortBy, setSortBy] = useState<SortKey>('rating');
  const [search, setSearch] = useState('');
  const [editingMember, setEditingMember] = useState<MemberProfile | null>(null);

  const [goals, setGoals] = useState('0');
  const [assists, setAssists] = useState('0');
  const [motm, setMotm] = useState('0');
  const [rating, setRating] = useState('7.0');
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [imageRemoved, setImageRemoved] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const approvedPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = members
      .filter((m) => m.role === 'player' && m.status === 'approved')
      .map((member) => {
        const stat = statsMap[member.id];
        return {
          member,
          goals: stat?.goals ?? 0,
          assists: stat?.assists ?? 0,
          motm: stat?.motm ?? 0,
          rating: stat?.rating ?? 0,
          imageUrl: stat?.imageUrl,
        };
      })
      .filter(({ member }) => {
        if (!q) return true;
        return (
          member.name.toLowerCase().includes(q) ||
          member.position.toLowerCase().includes(q) ||
          String(member.jerseyNumber).includes(q)
        );
      });

    base.sort((a, b) => {
      if (b[sortBy] !== a[sortBy]) return b[sortBy] - a[sortBy];
      if (b.goals !== a.goals) return b.goals - a.goals;
      return a.member.name.localeCompare(b.member.name);
    });
    return base;
  }, [members, statsMap, sortBy, search]);

  const topScorer = useMemo(() => {
    const list = members
      .filter((m) => m.role === 'player' && m.status === 'approved')
      .map((m) => ({ name: m.name, val: statsMap[m.id]?.goals ?? 0 }));
    list.sort((a, b) => b.val - a.val);
    return list[0]?.val ? list[0] : null;
  }, [members, statsMap]);

  const topAssist = useMemo(() => {
    const list = members
      .filter((m) => m.role === 'player' && m.status === 'approved')
      .map((m) => ({ name: m.name, val: statsMap[m.id]?.assists ?? 0 }));
    list.sort((a, b) => b.val - a.val);
    return list[0]?.val ? list[0] : null;
  }, [members, statsMap]);

  const topMotm = useMemo(() => {
    const list = members
      .filter((m) => m.role === 'player' && m.status === 'approved')
      .map((m) => ({ name: m.name, val: statsMap[m.id]?.motm ?? 0 }));
    list.sort((a, b) => b.val - a.val);
    return list[0]?.val ? list[0] : null;
  }, [members, statsMap]);

  const openEdit = (member: MemberProfile) => {
    const stat = statsMap[member.id];
    setEditingMember(member);
    setGoals(String(stat?.goals ?? 0));
    setAssists(String(stat?.assists ?? 0));
    setMotm(String(stat?.motm ?? 0));
    setRating(stat ? stat.rating.toFixed(1) : '7.0');
    setImageUrl(stat?.imageUrl);
    setImageRemoved(false);
    setError(null);
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image must be under 10 MB.');
      return;
    }
    setError(null);
    setImageBusy(true);
    try {
      let compressed = await compressImageFile(file, 900, 0.72);
      if (compressed.length > 340000) {
        compressed = await compressImageFile(file, 720, 0.62);
      }
      if (compressed.length > 340000) {
        compressed = await compressImageFile(file, 560, 0.55);
      }
      setImageUrl(compressed);
      setImageRemoved(false);
    } catch {
      setError('Could not process image. Try a smaller photo.');
    } finally {
      setImageBusy(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember || saving) return;

    const g = Math.max(0, Math.min(999, Math.round(Number(goals) || 0)));
    const a = Math.max(0, Math.min(999, Math.round(Number(assists) || 0)));
    const m = Math.max(0, Math.min(999, Math.round(Number(motm) || 0)));
    const rRaw = Number(rating);
    const r = Number.isFinite(rRaw) ? Math.max(0, Math.min(10, Math.round(rRaw * 10) / 10)) : 0;

    setSaving(true);
    setError(null);
    try {
      await onSavePlayerStat(editingMember.id, {
        goals: g,
        assists: a,
        motm: m,
        rating: r,
        imageUrl: imageRemoved ? null : imageUrl,
      });
      setEditingMember(null);
    } catch {
      setError('Could not save player stats.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-wide text-white sm:text-4xl">
          Player Stats
        </h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Goals, assists, Best Player awards & ratings for every squad member.
        </p>
      </div>

      {/* Season Leaders */}
      {(topScorer || topAssist || topMotm) && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#A855F7]/40 bg-gradient-to-br from-[#1A1238] via-[#0B152D] to-[#0B152D] p-4">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#C084FC]">
              <Target className="h-3.5 w-3.5" />
              Top Scorer
            </p>
            <p className="mt-1.5 truncate font-display text-2xl font-bold text-white">
              {topScorer ? topScorer.name : '—'}
            </p>
            <p className="text-xs text-[#CBD5E1] tabular-nums">
              {topScorer ? `${topScorer.val} Goals` : 'No data yet'}
            </p>
          </div>
          <div className="rounded-xl border border-[#18284B] bg-[#0B152D] p-4">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#C084FC]">
              <Zap className="h-3.5 w-3.5" />
              Most Assists
            </p>
            <p className="mt-1.5 truncate font-display text-2xl font-bold text-white">
              {topAssist ? topAssist.name : '—'}
            </p>
            <p className="text-xs text-[#CBD5E1] tabular-nums">
              {topAssist ? `${topAssist.val} Assists` : 'No data yet'}
            </p>
          </div>
          <div className="rounded-xl border border-[#18284B] bg-[#0B152D] p-4">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#C084FC]">
              <Award className="h-3.5 w-3.5" />
              Best Player
            </p>
            <p className="mt-1.5 truncate font-display text-2xl font-bold text-white">
              {topMotm ? topMotm.name : '—'}
            </p>
            <p className="text-xs text-[#CBD5E1] tabular-nums">
              {topMotm ? `${topMotm.val}x MOTM` : 'No data yet'}
            </p>
          </div>
        </div>
      )}

      {/* Sort & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#18284B] bg-[#0B152D] p-1">
          {(
            [
              ['rating', 'Rating'],
              ['goals', 'Goals'],
              ['assists', 'Assists'],
              ['motm', 'Best Player'],
            ] as Array<[SortKey, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSortBy(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                sortBy === key
                  ? 'bg-[#A855F7] text-white'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="relative w-full sm:w-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search player..."
            className="w-full rounded-lg border border-[#18284B] bg-[#0B152D] py-2 pl-9 pr-3 text-sm text-white placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
          />
        </label>
      </div>

      {/* Player Cards */}
      {approvedPlayers.length === 0 ? (
        <p className="rounded-xl border border-[#18284B] bg-[#0B152D] px-5 py-10 text-center text-sm text-[#94A3B8]">
          No approved players yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {approvedPlayers.map(({ member, goals: g, assists: a, motm: m, rating: r, imageUrl: cardImg }) => {
            const isSelf = member.id === currentUser.id;
            const displayImage = cardImg || member.photoDataUrl;
            return (
              <article
                key={member.id}
                className={`overflow-hidden rounded-2xl border bg-[#0B152D] transition-colors ${
                  isSelf ? 'border-[#A855F7]/70' : 'border-[#18284B]'
                }`}
              >
                {/* Card Visual Header */}
                <div className="relative h-48 w-full overflow-hidden bg-gradient-to-br from-[#2E1065] via-[#101E3D] to-[#060D1F]">
                  {displayImage ? (
                    <img
                      src={displayImage}
                      alt={member.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <Avatar
                        name={member.name}
                        jerseyNumber={member.jerseyNumber}
                        size="lg"
                        ring="gold"
                      />
                    </div>
                  )}

                  {/* Bottom fade */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0B152D] via-[#0B152D]/70 to-transparent"
                  />

                  {/* Rating badge */}
                  <div className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-lg border border-[#A855F7]/50 bg-[#060D1F]/85 px-2.5 py-1 backdrop-blur-md">
                    <Star className="h-3.5 w-3.5 fill-[#C084FC] text-[#C084FC]" />
                    <span className="font-mono text-sm font-bold text-white tabular-nums">
                      {r.toFixed(1)}
                    </span>
                  </div>

                  {/* Admin edit button */}
                  {isManager && (
                    <button
                      type="button"
                      onClick={() => openEdit(member)}
                      className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg border border-white/25 bg-[#060D1F]/85 px-2.5 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md hover:border-[#A855F7] hover:text-[#C084FC]"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                  )}

                  {/* Player name & jersey */}
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 px-4 pb-2.5">
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-2xl font-bold leading-none text-white">
                        {member.name}
                      </h2>
                      <p className="mt-1 text-[11px] font-medium text-[#C084FC]">
                        {member.positionGroup} · {member.position}
                      </p>
                    </div>
                    <span className="font-display text-2xl font-extrabold text-white/90 tabular-nums">
                      #{member.jerseyNumber}
                    </span>
                  </div>
                </div>

                {/* Stat Tiles */}
                <div className="grid grid-cols-3 divide-x divide-[#18284B] border-t border-[#18284B] bg-[#081024]">
                  <div className="px-2 py-3 text-center">
                    <p className="font-display text-2xl font-bold text-white tabular-nums">{g}</p>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                      Goals
                    </p>
                  </div>
                  <div className="px-2 py-3 text-center">
                    <p className="font-display text-2xl font-bold text-white tabular-nums">{a}</p>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                      Assists
                    </p>
                  </div>
                  <div className="px-2 py-3 text-center">
                    <p className="font-display text-2xl font-bold text-[#C084FC] tabular-nums">
                      {m}
                    </p>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                      Best Player
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Admin Edit Stats Modal */}
      {isManager && editingMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setEditingMember(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#A855F7]/40 bg-[#0B152D] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#18284B] pb-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">
                  Edit Stats · {editingMember.name}
                </h2>
                <p className="text-xs text-[#C084FC]">#{editingMember.jerseyNumber} · {editingMember.positionGroup}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="text-[#94A3B8] hover:text-white"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              {/* Card Image Picker */}
              <div>
                <span className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                  Player Stats Image
                </span>
                <div className="relative h-40 w-full overflow-hidden rounded-xl border border-[#1E315C] bg-[#060D1F]">
                  {!imageRemoved && (imageUrl || editingMember.photoDataUrl) ? (
                    <img
                      src={imageUrl || editingMember.photoDataUrl}
                      alt={editingMember.name}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-[#64748B]">
                      No custom image
                    </div>
                  )}
                  <div className="absolute bottom-2 right-2 flex items-center gap-2">
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImagePick}
                      className="hidden"
                    />
                    {!imageRemoved && imageUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setImageUrl(undefined);
                          setImageRemoved(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#C42838]/60 bg-[#060D1F]/85 px-2.5 py-1.5 text-[11px] text-[#FCA5A5]"
                      >
                        <Trash2 className="h-3 w-3" />
                        Remove
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={imageBusy}
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[11px] font-semibold text-[#060D1F] disabled:opacity-60"
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      {imageBusy ? 'Loading...' : imageUrl ? 'Change Image' : 'Add Image'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-xs text-[#CBD5E1]">Goals (Score)</span>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={goals}
                    onChange={(e) => setGoals(e.target.value)}
                    className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3 py-2 text-sm text-white tabular-nums focus:border-[#A855F7] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs text-[#CBD5E1]">Assists</span>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={assists}
                    onChange={(e) => setAssists(e.target.value)}
                    className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3 py-2 text-sm text-white tabular-nums focus:border-[#A855F7] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs text-[#CBD5E1]">Best Player (Times)</span>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={motm}
                    onChange={(e) => setMotm(e.target.value)}
                    className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3 py-2 text-sm text-white tabular-nums focus:border-[#A855F7] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs text-[#CBD5E1]">Player Rating (0–10)</span>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={10}
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3 py-2 text-sm text-white tabular-nums focus:border-[#A855F7] focus:outline-none"
                  />
                </label>
              </div>

              {error && <p className="text-xs text-[#FCA5A5]">{error}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="rounded-lg border border-[#1E315C] px-4 py-2 text-sm text-[#CBD5E1]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || imageBusy}
                  className="rounded-lg bg-white px-5 py-2 text-sm font-semibold text-[#060D1F] hover:bg-[#E2E8F0] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Stats'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
