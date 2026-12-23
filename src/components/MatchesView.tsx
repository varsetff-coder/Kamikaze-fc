import React, { useMemo, useState } from 'react';
import { Calendar, ChevronDown, ChevronUp, MapPin, Pencil, Plus, Shirt, Trash2, X } from 'lucide-react';
import { CLUB_NAME, MatchCallUp, MemberProfile, RsvpStatus } from '../types';
import { formatMatchDate, formatMatchTime } from '../utils/storage';
import { Avatar } from './Avatar';

interface MatchesViewProps {
  currentUser: MemberProfile;
  isManager: boolean;
  members: MemberProfile[];
  matches: MatchCallUp[];
  onRsvp: (matchId: string, status: RsvpStatus, note?: string) => void;
  onAddMatch: (payload: Omit<MatchCallUp, 'id' | 'rsvps' | 'createdAt'>) => void;
  onUpdateMatch: (matchId: string, payload: Omit<MatchCallUp, 'id' | 'rsvps' | 'createdAt'>) => void;
  onDeleteMatch: (matchId: string) => void;
}

export const MatchesView: React.FC<MatchesViewProps> = ({
  currentUser,
  isManager,
  members,
  matches,
  onRsvp,
  onAddMatch,
  onUpdateMatch,
  onDeleteMatch,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(matches[0]?.id || null);
  const [rsvpNotes, setRsvpNotes] = useState<Record<string, string>>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);

  const [opponent, setOpponent] = useState('');
  const [dateTime, setDateTime] = useState(() => {
    const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    d.setHours(19, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [venue, setVenue] = useState('Central Floodlit Ground — Pitch 2');
  const [competition, setCompetition] = useState('Division League');
  const [kitColor, setKitColor] = useState('Midnight Navy & White');
  const [callUpNote, setCallUpNote] = useState('');

  const approvedPlayers = useMemo(
    () =>
      members
        .filter((m) => m.role === 'player' && m.status === 'approved')
        .sort((a, b) => a.jerseyNumber - b.jerseyNumber),
    [members]
  );

  const sortedMatches = useMemo(
    () => [...matches].sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime()),
    [matches]
  );

  const openCreate = () => {
    setEditingMatchId(null);
    setOpponent('');
    const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    d.setHours(19, 0, 0, 0);
    setDateTime(d.toISOString().slice(0, 16));
    setVenue('Central Floodlit Ground — Pitch 2');
    setCompetition('Division League');
    setKitColor('Midnight Navy & White');
    setCallUpNote('');
    setModalOpen(true);
  };

  const openEdit = (match: MatchCallUp) => {
    setEditingMatchId(match.id);
    setOpponent(match.opponent);
    setDateTime(new Date(match.dateTime).toISOString().slice(0, 16));
    setVenue(match.venue);
    setCompetition(match.competition);
    setKitColor(match.kitColor);
    setCallUpNote(match.callUpNote);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!opponent.trim() || !venue.trim() || !dateTime) return;
    const payload = {
      opponent: opponent.trim(),
      dateTime: new Date(dateTime).toISOString(),
      venue: venue.trim(),
      competition: competition.trim() || 'Match',
      kitColor: kitColor.trim() || 'Midnight Navy & White',
      callUpNote: callUpNote.trim(),
    };
    if (editingMatchId) {
      onUpdateMatch(editingMatchId, payload);
    } else {
      onAddMatch(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold tracking-wide text-[#F8FAFC]">
          New Match Details
        </h1>

        {isManager && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#060D1F] hover:bg-[#F1F5F9] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            New Match
          </button>
        )}
      </div>

      {sortedMatches.length === 0 ? (
        <div className="rounded-xl border border-[#18284B] bg-[#0B152D] p-10 text-center text-sm text-[#94A3B8]">
          No matches yet.
        </div>
      ) : (
        <div className="space-y-4">
          {sortedMatches.map((match) => {
            const isPast = new Date(match.dateTime).getTime() < Date.now() - 2 * 60 * 60 * 1000;
            const going = approvedPlayers.filter((p) => match.rsvps[p.id]?.status === 'going').length;
            const maybe = approvedPlayers.filter((p) => match.rsvps[p.id]?.status === 'maybe').length;
            const out = approvedPlayers.filter((p) => match.rsvps[p.id]?.status === 'out').length;
            const myRsvp = match.rsvps[currentUser.id];
            const isExpanded = expandedId === match.id;
            const draftNote = rsvpNotes[match.id] ?? myRsvp?.note ?? '';

            return (
              <article
                key={match.id}
                className="overflow-hidden rounded-xl border border-[#18284B] bg-[#0B152D]"
              >
                <div className="p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-2">
                      <p className="text-xs text-[#94A3B8]">
                        <span className={isPast ? 'text-[#64748B]' : 'text-[#C084FC]'}>
                          {isPast ? 'Past' : 'Upcoming'}
                        </span>{' '}
                        · {match.competition}
                      </p>
                      <h2 className="font-display text-3xl font-bold text-[#F8FAFC]">
                        {CLUB_NAME} vs {match.opponent}
                      </h2>
                      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#CBD5E1]">
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <Calendar className="h-3.5 w-3.5 text-[#C084FC]" />
                          {formatMatchDate(match.dateTime)} · {formatMatchTime(match.dateTime)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#C084FC]" />
                          {match.venue}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Shirt className="h-3.5 w-3.5 text-[#C084FC]" />
                          {match.kitColor}
                        </span>
                      </div>
                      {match.callUpNote && (
                        <p className="max-w-2xl text-xs text-[#94A3B8]">{match.callUpNote}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-5 shrink-0 tabular-nums">
                      <div className="text-center">
                        <p className="font-display text-2xl font-bold text-[#C084FC]">{going}</p>
                        <p className="text-[11px] text-[#94A3B8]">Going</p>
                      </div>
                      <div className="text-center">
                        <p className="font-display text-2xl font-bold text-[#CBD5E1]">{maybe}</p>
                        <p className="text-[11px] text-[#94A3B8]">Maybe</p>
                      </div>
                      <div className="text-center">
                        <p className="font-display text-2xl font-bold text-[#EE5C6A]">{out}</p>
                        <p className="text-[11px] text-[#94A3B8]">Out</p>
                      </div>
                    </div>
                  </div>

                  {!isManager && !isPast && (
                    <div className="mt-4 flex flex-col gap-2.5 border-t border-[#18284B] pt-4 sm:flex-row sm:items-center">
                      <div className="grid grid-cols-3 gap-2 sm:w-64 shrink-0">
                        {(['going', 'maybe', 'out'] as RsvpStatus[]).map((status) => {
                          const active = myRsvp?.status === status;
                          const label =
                            status === 'going' ? 'Going' : status === 'maybe' ? 'Maybe' : 'Out';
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
                              onClick={() => onRsvp(match.id, status, draftNote.trim() || undefined)}
                              className={`rounded-lg border py-2 text-xs font-semibold ${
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
                      <input
                        type="text"
                        value={draftNote}
                        onChange={(e) =>
                          setRsvpNotes((prev) => ({ ...prev, [match.id]: e.target.value }))
                        }
                        onBlur={() => {
                          if (myRsvp) onRsvp(match.id, myRsvp.status, draftNote.trim() || undefined);
                        }}
                        placeholder="Note (optional)"
                        className="flex-1 rounded-lg border border-[#1E315C] bg-[#060D1F] px-3 py-2 text-xs text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
                      />
                    </div>
                  )}

                  <div className="mt-4 flex items-center justify-between border-t border-[#18284B] pt-3 text-xs">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : match.id)}
                      className="inline-flex items-center gap-1.5 font-medium text-[#CBD5E1] hover:text-[#C084FC]"
                    >
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      {isExpanded ? 'Hide RSVP list' : `RSVP list (${approvedPlayers.length})`}
                    </button>

                    {isManager && (
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openEdit(match)}
                          className="inline-flex items-center gap-1 font-medium text-[#C084FC] hover:underline"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMatch(match.id)}
                          className="inline-flex items-center gap-1 text-[#94A3B8] hover:text-[#EE5C6A]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-[#18284B] bg-[#060D1F]/70 px-5 py-3 overflow-x-auto">
                    <table className="w-full min-w-[460px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#18284B] text-[#64748B]">
                          <th className="py-2 pr-4 font-medium">Player</th>
                          <th className="py-2 pr-4 font-medium">Pos</th>
                          <th className="py-2 pr-4 font-medium">RSVP</th>
                          <th className="py-2 font-medium">Note</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#111E3A]">
                        {approvedPlayers.map((player) => {
                          const rsvp = match.rsvps[player.id];
                          const statusText =
                            rsvp?.status === 'going'
                              ? 'Going'
                              : rsvp?.status === 'maybe'
                              ? 'Maybe'
                              : rsvp?.status === 'out'
                              ? 'Out'
                              : '—';
                          const statusCls =
                            rsvp?.status === 'going'
                              ? 'text-[#C084FC] font-semibold'
                              : rsvp?.status === 'maybe'
                              ? 'text-[#CBD5E1]'
                              : rsvp?.status === 'out'
                              ? 'text-[#EE5C6A] font-semibold'
                              : 'text-[#64748B]';
                          return (
                            <tr key={player.id}>
                              <td className="py-2 pr-4">
                                <div className="flex items-center gap-2">
                                  <Avatar
                                    name={player.name}
                                    photoDataUrl={player.photoDataUrl}
                                    jerseyNumber={player.jerseyNumber}
                                    size="xs"
                                  />
                                  <span className="font-medium text-[#F1F5F9]">{player.name}</span>
                                  <span className="font-mono text-[#64748B] tabular-nums">
                                    #{player.jerseyNumber}
                                  </span>
                                </div>
                              </td>
                              <td className="py-2 pr-4 text-[#94A3B8]">{player.positionGroup}</td>
                              <td className={`py-2 pr-4 ${statusCls}`}>{statusText}</td>
                              <td className="py-2 text-[#94A3B8]">{rsvp?.note || '—'}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {isManager && modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#1E315C] bg-[#0B152D] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#18284B] pb-3">
              <h2 className="font-display text-2xl font-bold text-[#F1F5F9]">
                {editingMatchId ? 'Edit Match' : 'New Match'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              <label className="block">
                <span className="mb-1 block text-xs text-[#CBD5E1]">Opponent</span>
                <input
                  type="text"
                  value={opponent}
                  onChange={(e) => setOpponent(e.target.value)}
                  required
                  className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-[#F1F5F9] focus:border-[#A855F7] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs text-[#CBD5E1]">Date & Time</span>
                  <input
                    type="datetime-local"
                    value={dateTime}
                    onChange={(e) => setDateTime(e.target.value)}
                    required
                    className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-[#F1F5F9] focus:border-[#A855F7] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs text-[#CBD5E1]">Competition</span>
                  <input
                    type="text"
                    value={competition}
                    onChange={(e) => setCompetition(e.target.value)}
                    className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-[#F1F5F9] focus:border-[#A855F7] focus:outline-none"
                  />
                </label>
              </div>

              <label className="block">
                <span className="mb-1 block text-xs text-[#CBD5E1]">Venue</span>
                <input
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  required
                  className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-[#F1F5F9] focus:border-[#A855F7] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs text-[#CBD5E1]">Kit</span>
                <input
                  type="text"
                  value={kitColor}
                  onChange={(e) => setKitColor(e.target.value)}
                  className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-[#F1F5F9] focus:border-[#A855F7] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs text-[#CBD5E1]">Note</span>
                <textarea
                  value={callUpNote}
                  onChange={(e) => setCallUpNote(e.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-[#F1F5F9] focus:border-[#A855F7] focus:outline-none"
                />
              </label>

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
                  className="rounded-lg bg-white px-5 py-2 text-sm font-semibold text-[#060D1F] hover:bg-[#F1F5F9]"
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
