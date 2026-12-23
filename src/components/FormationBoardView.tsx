import React, { useMemo, useRef, useState } from 'react';
import { RotateCcw, Save, Sparkles, UserMinus } from 'lucide-react';
import { FormationKey, FormationState, MemberProfile, PitchSlot } from '../types';
import { FORMATION_PRESETS } from '../data/seed';
import { Avatar } from './Avatar';

interface FormationBoardViewProps {
  currentUser: MemberProfile;
  isManager: boolean;
  members: MemberProfile[];
  formation: FormationState;
  onSaveFormation: (next: FormationState) => void;
}

const SIX_A_SIDE: FormationKey[] = ['2-2-1', '1-3-1'];
const ELEVEN_A_SIDE: FormationKey[] = ['4-3-3', '4-4-2', '4-2-3-1', '3-5-2'];

export const FormationBoardView: React.FC<FormationBoardViewProps> = ({
  currentUser,
  isManager,
  members,
  formation,
  onSaveFormation,
}) => {
  const pitchRef = useRef<HTMLDivElement | null>(null);

  const [draftFormation, setDraftFormation] = useState<FormationKey>(formation.activeFormation);
  const [draftSlots, setDraftSlots] = useState<PitchSlot[]>(formation.slots);
  const [draftNotes, setDraftNotes] = useState(formation.tacticalNotes);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [draggingSlotId, setDraggingSlotId] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  const approvedPlayers = useMemo(
    () =>
      members
        .filter((m) => m.role === 'player' && m.status === 'approved')
        .sort((a, b) => a.jerseyNumber - b.jerseyNumber),
    [members]
  );

  const assignedPlayerIds = useMemo(
    () => new Set(draftSlots.map((s) => s.playerId).filter(Boolean) as string[]),
    [draftSlots]
  );

  const benchPlayers = useMemo(
    () => approvedPlayers.filter((p) => !assignedPlayerIds.has(p.id)),
    [approvedPlayers, assignedPlayerIds]
  );

  const selectedSlot = draftSlots.find((s) => s.id === selectedSlotId) || null;
  const isSixASide = SIX_A_SIDE.includes(draftFormation);

  const commitChange = (nextSlots: PitchSlot[], nextKey = draftFormation, nextNotes = draftNotes) => {
    setDraftSlots(nextSlots);
    setDraftFormation(nextKey);
    setDraftNotes(nextNotes);
    onSaveFormation({
      activeFormation: nextKey,
      slots: nextSlots,
      tacticalNotes: nextNotes,
      updatedAt: new Date().toISOString(),
    });
  };

  const handlePresetSwitch = (key: FormationKey) => {
    if (!isManager) return;
    const preset = FORMATION_PRESETS[key];
    const existingIds = draftSlots.map((s) => s.playerId).filter(Boolean) as string[];
    const nextSlots: PitchSlot[] = preset.map((slot, i) => ({
      ...slot,
      playerId: existingIds[i] || null,
    }));
    setSelectedSlotId(null);
    commitChange(nextSlots, key, draftNotes);
  };

  const handleAutoFill = () => {
    if (!isManager) return;
    const used = new Set<string>();
    const nextSlots: PitchSlot[] = draftSlots.map((slot) => {
      const exactMatch = approvedPlayers.find(
        (p) => !used.has(p.id) && p.positionGroup === slot.group
      );
      const fallback = approvedPlayers.find((p) => !used.has(p.id));
      const pick = exactMatch || fallback || null;
      if (pick) used.add(pick.id);
      return { ...slot, playerId: pick ? pick.id : null };
    });
    commitChange(nextSlots);
  };

  const handleClear = () => {
    if (!isManager) return;
    commitChange(draftSlots.map((s) => ({ ...s, playerId: null })));
    setSelectedSlotId(null);
  };

  const handleAssignPlayer = (slotId: string, playerId: string | null) => {
    if (!isManager) return;
    const nextSlots = draftSlots.map((slot) => {
      if (playerId && slot.playerId === playerId && slot.id !== slotId) {
        return { ...slot, playerId: null };
      }
      if (slot.id === slotId) {
        return { ...slot, playerId };
      }
      return slot;
    });
    commitChange(nextSlots);
  };

  const handleSaveNotes = () => {
    if (!isManager) return;
    commitChange(draftSlots, draftFormation, draftNotes);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1600);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>, slotId: string) => {
    setSelectedSlotId(slotId);
    if (!isManager) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingSlotId(slotId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>, slotId: string) => {
    if (!isManager || draggingSlotId !== slotId || !pitchRef.current) return;
    const rect = pitchRef.current.getBoundingClientRect();
    const clampedX = Math.max(8, Math.min(92, Math.round((((e.clientX - rect.left) / rect.width) * 100) * 10) / 10));
    const clampedY = Math.max(8, Math.min(92, Math.round((((e.clientY - rect.top) / rect.height) * 100) * 10) / 10));
    setDraftSlots((prev) =>
      prev.map((s) => (s.id === slotId ? { ...s, x: clampedX, y: clampedY } : s))
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>, slotId: string) => {
    if (!isManager || draggingSlotId !== slotId) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setDraggingSlotId(null);
    onSaveFormation({
      activeFormation: draftFormation,
      slots: draftSlots,
      tacticalNotes: draftNotes,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wide text-[#F8FAFC]">
            Formation · {draftFormation} ({isSixASide ? '6v6' : '11v11'})
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 6v6 Group */}
          <div className="inline-flex items-center gap-1 rounded-lg border border-[#A855F7]/40 bg-[#0B152D] p-1">
            <span className="px-2 text-[11px] font-semibold text-[#C084FC]">6v6</span>
            {SIX_A_SIDE.map((key) => {
              const active = draftFormation === key;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={!isManager && !active}
                  onClick={() => handlePresetSwitch(key)}
                  className={`rounded-md px-2.5 py-1 font-mono text-xs font-semibold tabular-nums transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#060D1F]'
                      : isManager
                      ? 'text-[#94A3B8] hover:text-[#F1F5F9]'
                      : 'text-[#475569] cursor-default'
                  }`}
                >
                  {key}
                </button>
              );
            })}
          </div>

          {/* 11v11 Group */}
          <div className="inline-flex items-center gap-1 rounded-lg border border-[#18284B] bg-[#0B152D] p-1">
            <span className="px-2 text-[11px] font-semibold text-[#64748B]">11v11</span>
            {ELEVEN_A_SIDE.map((key) => {
              const active = draftFormation === key;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={!isManager && !active}
                  onClick={() => handlePresetSwitch(key)}
                  className={`rounded-md px-2.5 py-1 font-mono text-xs font-semibold tabular-nums transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#060D1F]'
                      : isManager
                      ? 'text-[#94A3B8] hover:text-[#F1F5F9]'
                      : 'text-[#475569] cursor-default'
                  }`}
                >
                  {key}
                </button>
              );
            })}
          </div>

          {isManager && (
            <>
              <button
                type="button"
                onClick={handleAutoFill}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#233B6E] bg-[#101E3D] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7] whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#C084FC]" />
                Auto-Fill
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E315C] px-3 py-1.5 text-xs font-medium text-[#94A3B8] hover:border-[#C42838] hover:text-[#EE5C6A] whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Interactive Pitch */}
        <div className="xl:col-span-7">
          <div
            ref={pitchRef}
            className="pitch-surface relative mx-auto aspect-[3/4] w-full max-w-[560px] overflow-hidden rounded-2xl border-2 border-[#1E315C] shadow-2xl touch-none select-none"
          >
            <svg
              viewBox="0 0 300 400"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <g stroke="rgba(255,255,255,0.48)" strokeWidth="1.4" fill="none">
                <rect x="12" y="12" width="276" height="376" />
                <line x1="12" y1="200" x2="288" y2="200" />
                <circle cx="150" cy="200" r="34" />
                <circle cx="150" cy="200" r="2.2" fill="rgba(255,255,255,0.65)" />
                <rect x="76" y="12" width="148" height="58" />
                <rect x="114" y="12" width="72" height="22" />
                <circle cx="150" cy="51" r="2" fill="rgba(255,255,255,0.65)" />
                <path d="M 124 70 A 30 30 0 0 0 176 70" />
                <rect x="76" y="330" width="148" height="58" />
                <rect x="114" y="366" width="72" height="22" />
                <circle cx="150" cy="349" r="2" fill="rgba(255,255,255,0.65)" />
                <path d="M 124 330 A 30 30 0 0 1 176 330" />
              </g>
            </svg>

            {draftSlots.map((slot) => {
              const player = slot.playerId
                ? approvedPlayers.find((p) => p.id === slot.playerId)
                : null;
              const isSelected = selectedSlotId === slot.id;
              const isSelf = player?.id === currentUser.id;
              const isGK = slot.group === 'GK';

              return (
                <button
                  key={slot.id}
                  type="button"
                  onPointerDown={(e) => handlePointerDown(e, slot.id)}
                  onPointerMove={(e) => handlePointerMove(e, slot.id)}
                  onPointerUp={(e) => handlePointerUp(e, slot.id)}
                  style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 focus:outline-none ${
                    isManager ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                  } ${draggingSlotId === slot.id ? 'z-30 scale-110' : isSelected ? 'z-20' : 'z-10'}`}
                >
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-full border-2 font-mono text-sm font-bold shadow-lg tabular-nums overflow-hidden ${
                      player
                        ? isGK
                          ? 'border-[#A855F7] bg-[#C42838] text-white'
                          : isSelf
                          ? 'border-[#F8FAFC] bg-white text-[#060D1F]'
                          : 'border-[#A855F7] bg-[#0B152D] text-[#F8FAFC]'
                        : 'border-dashed border-white/60 bg-[#060D1F]/70 text-white/80'
                    } ${isSelected ? 'ring-4 ring-[#A855F7]/45' : ''}`}
                  >
                    {player?.photoDataUrl ? (
                      <img
                        src={player.photoDataUrl}
                        alt={player.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : player ? (
                      `#${player.jerseyNumber}`
                    ) : (
                      '+'
                    )}
                  </div>
                  <span className="max-w-[84px] truncate rounded bg-[#060D1F]/90 px-1.5 py-0.5 text-[10px] font-semibold text-[#F8FAFC]">
                    {player ? player.name.split(' ')[0] : slot.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Compact side controls */}
        <div className="space-y-4 xl:col-span-5">
          <section className="rounded-xl border border-[#18284B] bg-[#0B152D] p-5">
            <div className="flex items-center justify-between border-b border-[#18284B] pb-3">
              <h2 className="font-display text-xl font-bold text-[#F1F5F9]">
                {selectedSlot ? `Slot · ${selectedSlot.label}` : 'Slot Details'}
              </h2>
              {selectedSlot?.playerId && isManager && (
                <button
                  type="button"
                  onClick={() => handleAssignPlayer(selectedSlot.id, null)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#FCA5A5] hover:underline"
                >
                  <UserMinus className="h-3.5 w-3.5" />
                  Remove
                </button>
              )}
            </div>

            {selectedSlot ? (
              <div className="mt-3 space-y-3">
                {selectedSlot.playerId &&
                  (() => {
                    const p = approvedPlayers.find((m) => m.id === selectedSlot.playerId);
                    return p ? (
                      <div className="flex items-center gap-3 rounded-lg bg-[#060D1F] p-3">
                        <Avatar
                          name={p.name}
                          photoDataUrl={p.photoDataUrl}
                          jerseyNumber={p.jerseyNumber}
                          size="md"
                          ring="gold"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#F1F5F9]">{p.name}</p>
                          <p className="text-xs text-[#94A3B8] tabular-nums">
                            {p.position} · #{p.jerseyNumber}
                          </p>
                        </div>
                      </div>
                    ) : null;
                  })()}

                {isManager && (
                  <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                    {approvedPlayers.map((p) => {
                      const inThisSlot = selectedSlot.playerId === p.id;
                      const elsewhere = assignedPlayerIds.has(p.id) && !inThisSlot;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleAssignPlayer(selectedSlot.id, p.id)}
                          className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs ${
                            inThisSlot
                              ? 'border-[#A855F7] bg-[#A855F7]/15 text-[#F8FAFC]'
                              : 'border-[#18284B] bg-[#060D1F] text-[#CBD5E1] hover:border-[#2B4680]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span className="font-mono font-semibold text-[#C084FC] tabular-nums w-6">
                              #{p.jerseyNumber}
                            </span>
                            <span className="truncate">{p.name}</span>
                          </span>
                          <span className="shrink-0 text-[11px] text-[#94A3B8]">
                            {inThisSlot ? 'Set' : elsewhere ? 'Swap' : p.positionGroup}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <p className="mt-3 text-xs text-[#94A3B8]">
                {isManager ? 'Tap or drag a marker on the pitch.' : 'Tap any marker to view player.'}
              </p>
            )}
          </section>

          {benchPlayers.length > 0 && (
            <section className="rounded-xl border border-[#18284B] bg-[#0B152D] p-5">
              <h2 className="font-display text-xl font-bold text-[#F1F5F9] border-b border-[#18284B] pb-3">
                Bench ({benchPlayers.length})
              </h2>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {benchPlayers.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    disabled={!isManager || !selectedSlot}
                    onClick={() => selectedSlot && handleAssignPlayer(selectedSlot.id, p.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border border-[#18284B] bg-[#060D1F] px-2.5 py-1.5 text-xs text-[#CBD5E1] ${
                      isManager && selectedSlot ? 'hover:border-[#A855F7]' : ''
                    }`}
                  >
                    <span className="font-mono text-[#C084FC] tabular-nums">#{p.jerseyNumber}</span>
                    <span>{p.name.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-xl border border-[#18284B] bg-[#0B152D] p-5">
            <div className="flex items-center justify-between border-b border-[#18284B] pb-3">
              <h2 className="font-display text-xl font-bold text-[#F1F5F9]">Game Plan</h2>
              {isManager && (
                <button
                  type="button"
                  onClick={handleSaveNotes}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1 text-xs font-semibold text-[#060D1F] hover:bg-[#F1F5F9]"
                >
                  <Save className="h-3.5 w-3.5" />
                  {savedToast ? 'Saved' : 'Save'}
                </button>
              )}
            </div>
            {isManager ? (
              <textarea
                value={draftNotes}
                onChange={(e) => setDraftNotes(e.target.value)}
                rows={3}
                className="mt-3 w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3 py-2 text-xs leading-relaxed text-[#F1F5F9] focus:border-[#A855F7] focus:outline-none"
              />
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
                {draftNotes || 'No notes posted.'}
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
