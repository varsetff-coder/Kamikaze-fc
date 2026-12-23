import React, { useMemo, useState } from 'react';
import { Banknote, CheckCircle2, Clock, Pencil, Plus, Trash2, X } from 'lucide-react';
import { FineRecord, FineStatus, MemberProfile } from '../types';
import { formatMatchDate } from '../utils/storage';

interface FinesViewProps {
  currentUser: MemberProfile;
  isManager: boolean;
  members: MemberProfile[];
  fines: FineRecord[];
  onAddFine: (payload: {
    playerId: string;
    playerName: string;
    amount: number;
    reason: string;
    status: FineStatus;
  }) => Promise<void>;
  onUpdateFine: (
    fineId: string,
    payload: {
      playerId: string;
      playerName: string;
      amount: number;
      reason: string;
      status: FineStatus;
    }
  ) => Promise<void>;
  onDeleteFine: (fineId: string) => Promise<void>;
}

export const FinesView: React.FC<FinesViewProps> = ({
  currentUser,
  isManager,
  members,
  fines,
  onAddFine,
  onUpdateFine,
  onDeleteFine,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | FineStatus>('all');
  const [playerFilter, setPlayerFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const approvedPlayers = useMemo(
    () =>
      members
        .filter((m) => m.role === 'player' && m.status === 'approved')
        .sort((a, b) => a.name.localeCompare(b.name)),
    [members]
  );

  const [playerId, setPlayerId] = useState('');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [status, setStatus] = useState<FineStatus>('pending');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visibleFines = useMemo(() => {
    return fines
      .filter((f) => (isManager ? true : f.playerId === currentUser.id))
      .filter((f) => (statusFilter === 'all' ? true : f.status === statusFilter))
      .filter((f) => (isManager && playerFilter !== 'all' ? f.playerId === playerFilter : true))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [fines, isManager, currentUser.id, statusFilter, playerFilter]);

  const scopedFines = useMemo(
    () =>
      isManager
        ? playerFilter === 'all'
          ? fines
          : fines.filter((f) => f.playerId === playerFilter)
        : fines.filter((f) => f.playerId === currentUser.id),
    [fines, isManager, currentUser.id, playerFilter]
  );

  const totalPending = scopedFines
    .filter((f) => f.status === 'pending')
    .reduce((sum, f) => sum + f.amount, 0);
  const totalPaid = scopedFines
    .filter((f) => f.status === 'paid')
    .reduce((sum, f) => sum + f.amount, 0);

  const openAdd = () => {
    setEditingId(null);
    setPlayerId(approvedPlayers[0]?.id || '');
    setAmount('');
    setReason('');
    setStatus('pending');
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (fine: FineRecord) => {
    setEditingId(fine.id);
    setPlayerId(fine.playerId);
    setAmount(String(fine.amount));
    setReason(fine.reason);
    setStatus(fine.status);
    setError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerId) {
      setError('Select a player.');
      return;
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Enter a valid amount.');
      return;
    }
    if (!reason.trim()) {
      setError('Enter the reason for the fine.');
      return;
    }
    const selectedPlayer = approvedPlayers.find((p) => p.id === playerId);
    const payload = {
      playerId,
      playerName: selectedPlayer?.name || 'Player',
      amount: Math.round(amt * 100) / 100,
      reason: reason.trim().slice(0, 240),
      status,
    };

    setSaving(true);
    setError(null);
    try {
      if (editingId) {
        await onUpdateFine(editingId, payload);
      } else {
        await onAddFine(payload);
      }
      setModalOpen(false);
    } catch {
      setError('Could not save fine.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePaid = async (fine: FineRecord) => {
    await onUpdateFine(fine.id, {
      playerId: fine.playerId,
      playerName: fine.playerName,
      amount: fine.amount,
      reason: fine.reason,
      status: fine.status === 'paid' ? 'pending' : 'paid',
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wide text-white sm:text-4xl">
            {isManager ? 'Player Fines' : 'My Fines'}
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            {isManager
              ? 'Assign, edit, and track club fines for each player.'
              : 'Your personal club fines and reasons (only visible to you & Admin).'}
          </p>
        </div>

        {isManager && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#060D1F] hover:bg-[#E2E8F0] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Add Fine
          </button>
        )}
      </div>

      {/* Summary Totals */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-[#C42838]/40 bg-[#0B152D] p-4">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FCA5A5]">
            <Clock className="h-3.5 w-3.5" />
            Pending Fine
          </p>
          <p className="mt-1.5 font-display text-3xl font-bold text-white tabular-nums">
            ৳{totalPending.toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border border-[#A855F7]/40 bg-[#0B152D] p-4">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C084FC]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Paid
          </p>
          <p className="mt-1.5 font-display text-3xl font-bold text-white tabular-nums">
            ৳{totalPaid.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-1 rounded-lg border border-[#18284B] bg-[#0B152D] p-1">
          {(['all', 'pending', 'paid'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                statusFilter === s
                  ? 'bg-[#A855F7] text-white'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {isManager && (
          <select
            value={playerFilter}
            onChange={(e) => setPlayerFilter(e.target.value)}
            className="rounded-lg border border-[#18284B] bg-[#0B152D] px-3 py-2 text-xs text-white focus:border-[#A855F7] focus:outline-none sm:w-56"
          >
            <option value="all">All Players</option>
            {approvedPlayers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (#{p.jerseyNumber})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Fines List */}
      {visibleFines.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#18284B] bg-[#0B152D] px-6 py-12 text-center">
          <Banknote className="h-7 w-7 text-[#C084FC]" />
          <p className="mt-2 text-sm font-medium text-white">No fines found</p>
          <p className="mt-1 text-xs text-[#94A3B8]">
            {isManager
              ? 'Tap "Add Fine" to assign a fine to a player.'
              : 'You have zero fines in this view.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleFines.map((fine) => (
            <article
              key={fine.id}
              className="flex flex-col gap-3 rounded-xl border border-[#18284B] bg-[#0B152D] p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold text-white">
                    {isManager ? fine.playerName : 'Club Fine'}
                  </h2>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      fine.status === 'paid'
                        ? 'bg-[#A855F7]/20 text-[#C084FC]'
                        : 'bg-[#C42838]/20 text-[#FCA5A5]'
                    }`}
                  >
                    {fine.status === 'paid' ? 'Paid' : 'Pending'}
                  </span>
                </div>
                <p className="text-sm text-[#CBD5E1]">{fine.reason}</p>
                <p className="text-[11px] text-[#64748B] tabular-nums">
                  {formatMatchDate(fine.createdAt)}
                </p>
              </div>

              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <p className="font-display text-2xl font-bold text-white tabular-nums">
                  ৳{fine.amount.toLocaleString()}
                </p>
                {isManager && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleTogglePaid(fine)}
                      className="rounded-lg border border-[#A855F7]/40 px-2.5 py-1.5 text-[11px] font-semibold text-[#C084FC] hover:bg-[#A855F7]/15"
                    >
                      {fine.status === 'paid' ? 'Mark Pending' : 'Mark Paid'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(fine)}
                      className="p-1.5 text-[#CBD5E1] hover:text-white"
                      aria-label="Edit fine"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteFine(fine.id)}
                      className="p-1.5 text-[#94A3B8] hover:text-[#EE5C6A]"
                      aria-label="Delete fine"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Admin Add/Edit Fine Modal */}
      {isManager && modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#A855F7]/40 bg-[#0B152D] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#18284B] pb-3">
              <h2 className="font-display text-2xl font-bold text-white">
                {editingId ? 'Edit Fine' : 'Add Fine'}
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
                <span className="mb-1 block text-xs text-[#CBD5E1]">Player</span>
                <select
                  value={playerId}
                  onChange={(e) => setPlayerId(e.target.value)}
                  required
                  className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3 py-2 text-sm text-white focus:border-[#A855F7] focus:outline-none"
                >
                  <option value="">Select player</option>
                  {approvedPlayers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (#{p.jerseyNumber})
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-xs text-[#CBD5E1]">Amount (৳ Taka)</span>
                  <input
                    type="number"
                    min={1}
                    max={1000000}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                    placeholder="e.g. 200"
                    className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3 py-2 text-sm text-white tabular-nums focus:border-[#A855F7] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs text-[#CBD5E1]">Status</span>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as FineStatus)}
                    className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3 py-2 text-sm text-white focus:border-[#A855F7] focus:outline-none"
                  >
                    <option value="pending">Pending</option>
                    <option value="paid">Paid</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="mb-1 block text-xs text-[#CBD5E1]">Reason</span>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={2}
                  maxLength={240}
                  required
                  placeholder="Why was this fine given?"
                  className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3 py-2 text-sm text-white focus:border-[#A855F7] focus:outline-none"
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
                  disabled={saving}
                  className="rounded-lg bg-white px-5 py-2 text-sm font-semibold text-[#060D1F] hover:bg-[#E2E8F0] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Fine'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
