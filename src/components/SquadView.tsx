import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MessageSquare,
  Pencil,
  Phone,
  Search,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { MemberProfile, PositionGroup } from '../types';
import { Avatar } from './Avatar';
import { PlayerProfileModal } from './PlayerProfileModal';

function formatTelHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, '');
  return `tel:${cleaned}`;
}

interface SquadViewProps {
  currentUser: MemberProfile;
  isManager: boolean;
  members: MemberProfile[];
  registrationCode: string;
  registrationCodeEnabled: boolean;
  adminEmail: string;
  onSaveRegistrationCode: (code: string, enabled: boolean) => Promise<void>;
  onUpdateAdminPassword: (newPassword: string) => Promise<void>;
  onApproveMember: (memberId: string) => void;
  onRejectMember: (memberId: string) => void;
  onEditMember: (member: MemberProfile) => void;
  onRemoveMember: (memberId: string) => void;
  onEditOwnProfile: () => void;
  onOpenChatWith: (playerId: string) => void;
  onMessageTeammate: (member: MemberProfile) => void;
}

const POSITION_FILTERS: Array<'ALL' | PositionGroup> = ['ALL', 'GK', 'DEF', 'MID', 'FWD'];

export const SquadView: React.FC<SquadViewProps> = ({
  currentUser,
  isManager,
  members,
  registrationCode,
  registrationCodeEnabled,
  adminEmail,
  onSaveRegistrationCode,
  onUpdateAdminPassword,
  onApproveMember,
  onRejectMember,
  onEditMember,
  onRemoveMember,
  onEditOwnProfile,
  onOpenChatWith,
  onMessageTeammate,
}) => {
  const [codeInput, setCodeInput] = useState(registrationCode);
  const [codeEnabled, setCodeEnabled] = useState(
    registrationCode ? registrationCodeEnabled : true
  );
  const [showCode, setShowCode] = useState(false);
  const [codeSaving, setCodeSaving] = useState(false);
  const [codeNotice, setCodeNotice] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [newAdminPass, setNewAdminPass] = useState('');
  const [confirmAdminPass, setConfirmAdminPass] = useState('');
  const [showAdminPass, setShowAdminPass] = useState(false);
  const [passSaving, setPassSaving] = useState(false);
  const [passNotice, setPassNotice] = useState<string | null>(null);

  useEffect(() => {
    setCodeInput(registrationCode);
    setCodeEnabled(registrationCode ? registrationCodeEnabled : true);
  }, [registrationCode, registrationCodeEnabled]);

  const handleSaveCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.trim();
    if (cleaned.length < 4 || cleaned.length > 24) {
      setCodeNotice('Code must be 4–24 characters.');
      return;
    }
    setCodeSaving(true);
    setCodeNotice(null);
    try {
      await onSaveRegistrationCode(cleaned, codeEnabled);
      setCodeNotice(codeEnabled ? 'Club code saved & active.' : 'Club code saved (OFF).');
      window.setTimeout(() => setCodeNotice(null), 2500);
    } catch {
      setCodeNotice('Could not save club code.');
    } finally {
      setCodeSaving(false);
    }
  };

  const handleCopyCode = async () => {
    if (!codeInput.trim()) return;
    try {
      await navigator.clipboard.writeText(codeInput.trim());
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore clipboard errors on restricted browsers
    }
  };
  const handleSaveAdminPass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newAdminPass.length < 6) {
      setPassNotice('Password must be at least 6 characters.');
      return;
    }
    if (newAdminPass !== confirmAdminPass) {
      setPassNotice('Passwords do not match.');
      return;
    }
    setPassSaving(true);
    setPassNotice(null);
    try {
      await onUpdateAdminPassword(newAdminPass);
      setNewAdminPass('');
      setConfirmAdminPass('');
      setPassNotice('Admin password updated & saved permanently.');
      window.setTimeout(() => setPassNotice(null), 2800);
    } catch (err) {
      setPassNotice(err instanceof Error ? err.message : 'Could not update admin password.');
    } finally {
      setPassSaving(false);
    }
  };

  const [filter, setFilter] = useState<'ALL' | PositionGroup>('ALL');
  const [search, setSearch] = useState('');
  const [viewingMember, setViewingMember] = useState<MemberProfile | null>(null);

  const pendingPlayers = useMemo(
    () => members.filter((m) => m.role === 'player' && m.status === 'pending'),
    [members]
  );

  const approvedPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members
      .filter((m) => m.role === 'player' && m.status === 'approved')
      .filter((m) => (filter === 'ALL' ? true : m.positionGroup === filter))
      .filter((m) => {
        if (!q) return true;
        return (
          m.name.toLowerCase().includes(q) ||
          m.position.toLowerCase().includes(q) ||
          String(m.jerseyNumber).includes(q) ||
          (m.phone ? m.phone.toLowerCase().includes(q) : false)
        );
      })
      .sort((a, b) => a.jerseyNumber - b.jerseyNumber);
  }, [members, filter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold tracking-wide text-[#F8FAFC]">Squad</h1>

        <button
          type="button"
          onClick={onEditOwnProfile}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#060D1F] hover:bg-[#F1F5F9] whitespace-nowrap"
        >
          <Pencil className="h-4 w-4" />
          Edit My Profile
        </button>
      </div>

      {isManager && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <section className="rounded-xl border border-[#18284B] bg-[#0B152D] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#C084FC]" />
                <h2 className="text-sm font-semibold text-[#F1F5F9]">Club Registration Code</h2>
              </div>
              <button
                type="button"
                onClick={() => setCodeEnabled((prev) => !prev)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  codeEnabled
                    ? 'bg-[#A855F7]/20 text-[#C084FC] border border-[#A855F7]/40'
                    : 'bg-[#101E3D] text-[#94A3B8] border border-[#1E315C]'
                }`}
              >
                {codeEnabled ? 'Required: ON' : 'Required: OFF'}
              </button>
            </div>
            <p className="mt-1 text-xs text-[#94A3B8]">
              When ON, only players who know this secret code can submit a registration request.
            </p>
            <form onSubmit={handleSaveCode} className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <input
                  type={showCode ? 'text' : 'password'}
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="Set a 4–24 character club code"
                  maxLength={24}
                  className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 pr-16 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
                />
                <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setShowCode((s) => !s)}
                    className="p-1 text-[#94A3B8] hover:text-[#F1F5F9]"
                    aria-label={showCode ? 'Hide code' : 'Show code'}
                  >
                    {showCode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="p-1 text-[#94A3B8] hover:text-[#C084FC]"
                    aria-label="Copy code"
                  >
                    {copiedCode ? <Check className="h-3.5 w-3.5 text-[#C084FC]" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={codeSaving}
                className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#060D1F] hover:bg-[#F1F5F9] disabled:opacity-60 whitespace-nowrap"
              >
                {codeSaving ? 'Saving...' : 'Save Code'}
              </button>
            </form>
            {codeNotice && <p className="mt-2 text-xs text-[#C084FC]">{codeNotice}</p>}
          </section>

          <section className="rounded-xl border border-[#18284B] bg-[#0B152D] p-5">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#FCA5A5]" />
              <h2 className="text-sm font-semibold text-[#F1F5F9]">Admin Password</h2>
            </div>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Permanent login password for <span className="text-[#CBD5E1]">{adminEmail}</span>.
            </p>
            <form onSubmit={handleSaveAdminPass} className="mt-3 space-y-2.5">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="relative">
                  <input
                    type={showAdminPass ? 'text' : 'password'}
                    value={newAdminPass}
                    onChange={(e) => setNewAdminPass(e.target.value)}
                    placeholder="New password"
                    minLength={6}
                    maxLength={64}
                    autoComplete="new-password"
                    className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3 py-2 pr-9 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPass((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#F1F5F9]"
                    aria-label={showAdminPass ? 'Hide password' : 'Show password'}
                  >
                    {showAdminPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
                <input
                  type={showAdminPass ? 'text' : 'password'}
                  value={confirmAdminPass}
                  onChange={(e) => setConfirmAdminPass(e.target.value)}
                  placeholder="Confirm password"
                  minLength={6}
                  maxLength={64}
                  autoComplete="new-password"
                  className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3 py-2 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={passSaving}
                className="rounded-lg bg-[#C42838] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D93646] disabled:opacity-60"
              >
                {passSaving ? 'Saving...' : 'Save Password'}
              </button>
            </form>
            {passNotice && <p className="mt-2 text-xs text-[#C084FC]">{passNotice}</p>}
          </section>
        </div>
      )}

      {isManager && pendingPlayers.length > 0 && (
        <section className="rounded-xl border border-[#A855F7]/40 bg-[#0B152D] p-5">
          <h2 className="font-display mb-3 text-xl font-bold text-[#C084FC]">
            Pending ({pendingPlayers.length})
          </h2>
          <div className="divide-y divide-[#18284B]">
            {pendingPlayers.map((player) => (
              <div
                key={player.id}
                className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    name={player.name}
                    photoDataUrl={player.photoDataUrl}
                    jerseyNumber={player.jerseyNumber}
                    size="sm"
                    ring="gold"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#F1F5F9]">{player.name}</p>
                    <p className="text-xs text-[#94A3B8] tabular-nums">
                      {player.positionGroup} · #{player.jerseyNumber} · Age {player.age}
                    </p>
                    {player.phone && (
                      <a
                        href={formatTelHref(player.phone)}
                        className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[#C084FC] tabular-nums hover:underline"
                      >
                        <Phone className="h-3 w-3" />
                        {player.phone}
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onApproveMember(player.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#060D1F] hover:bg-[#F1F5F9]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => onRejectMember(player.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#C42838]/50 px-3 py-1.5 text-xs text-[#FCA5A5] hover:bg-[#C42838]/10"
                  >
                    <X className="h-3.5 w-3.5" />
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#18284B] bg-[#0B152D] p-1">
          {POSITION_FILTERS.map((group) => (
            <button
              key={group}
              type="button"
              onClick={() => setFilter(group)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                filter === group ? 'bg-white text-[#060D1F]' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {group === 'ALL' ? 'All' : group}
            </button>
          ))}
        </div>

        <label className="relative w-full sm:w-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            className="w-full rounded-lg border border-[#18284B] bg-[#0B152D] py-2 pl-9 pr-3 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
          />
        </label>
      </div>

      {approvedPlayers.length === 0 ? (
        <p className="rounded-xl border border-[#18284B] bg-[#0B152D] px-5 py-8 text-center text-sm text-[#94A3B8]">
          No approved players yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {approvedPlayers.map((player) => {
            const isSelf = player.id === currentUser.id;
            return (
              <article
                key={player.id}
                className="flex flex-col justify-between rounded-xl border border-[#18284B] bg-[#0B152D] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      name={player.name}
                      photoDataUrl={player.photoDataUrl}
                      jerseyNumber={player.jerseyNumber}
                      size="md"
                      ring={isSelf ? 'gold' : 'navy'}
                    />
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-[#F1F5F9]">{player.name}</h3>
                      <p className="text-xs text-[#C084FC]">{player.positionGroup}</p>
                      <p className="text-xs text-[#94A3B8] tabular-nums">Age {player.age}</p>
                      {(isManager || isSelf) && player.phone && (
                        <a
                          href={formatTelHref(player.phone)}
                          className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#CBD5E1] tabular-nums hover:text-[#C084FC]"
                        >
                          <Phone className="h-3 w-3 text-[#C084FC]" />
                          {player.phone}
                        </a>
                      )}
                    </div>
                  </div>
                  <span className="font-display text-2xl font-extrabold text-[#F1F5F9]/85 tabular-nums">
                    #{player.jerseyNumber}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-end gap-3 border-t border-[#18284B] pt-3 text-xs">
                  {isManager ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setViewingMember(player)}
                        className="inline-flex items-center gap-1 text-[#CBD5E1] hover:text-[#C084FC]"
                      >
                        <User className="h-3.5 w-3.5" />
                        Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditMember(player)}
                        className="inline-flex items-center gap-1 font-medium text-[#C084FC] hover:underline"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenChatWith(player.id)}
                        className="inline-flex items-center gap-1 text-[#CBD5E1] hover:text-[#C084FC]"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Chat
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveMember(player.id)}
                        className="text-[#94A3B8] hover:text-[#EE5C6A]"
                        aria-label={`Remove ${player.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : isSelf ? (
                    <button
                      type="button"
                      onClick={onEditOwnProfile}
                      className="inline-flex items-center gap-1 font-medium text-[#C084FC] hover:underline"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit My Profile
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setViewingMember(player)}
                        className="inline-flex items-center gap-1 text-[#CBD5E1] hover:text-[#C084FC]"
                      >
                        <User className="h-3.5 w-3.5" />
                        Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => onMessageTeammate(player)}
                        className="inline-flex items-center gap-1 font-medium text-[#C084FC] hover:underline"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Message
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {viewingMember && (
        <PlayerProfileModal
          member={viewingMember}
          showContact={isManager || viewingMember.id === currentUser.id}
          onClose={() => setViewingMember(null)}
          onMessage={() => {
            const target = viewingMember;
            setViewingMember(null);
            if (isManager) {
              onOpenChatWith(target.id);
            } else {
              onMessageTeammate(target);
            }
          }}
        />
      )}
    </div>
  );
};
