import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, Send } from 'lucide-react';
import { ChatMessage, ChatTag, MemberProfile } from '../types';
import { formatRelativeTime } from '../utils/storage';
import { Avatar } from './Avatar';

interface ChatViewProps {
  currentUser: MemberProfile;
  members: MemberProfile[];
  messages: ChatMessage[];
  initialSelectedPlayerId?: string | null;
  onSendMessage: (playerId: string, tag: ChatTag, text: string) => void;
  onMarkThreadRead: (playerId: string) => void;
}

const CHAT_TAGS: ChatTag[] = ['Problem', 'Plan', 'Fitness', 'General'];

const TAG_TEXT_COLOR: Record<ChatTag, string> = {
  Problem: 'text-[#EE5C6A]',
  Plan: 'text-[#C084FC]',
  Fitness: 'text-emerald-400',
  General: 'text-[#94A3B8]',
};

const TAG_ACTIVE_BUTTON: Record<ChatTag, string> = {
  Problem: 'bg-[#C42838] text-white border-[#C42838]',
  Plan: 'bg-white text-[#060D1F] border-[#A855F7]',
  Fitness: 'bg-emerald-600 text-white border-emerald-600',
  General: 'bg-[#233B6E] text-[#F1F5F9] border-[#233B6E]',
};

export const ChatView: React.FC<ChatViewProps> = ({
  currentUser,
  members,
  messages,
  initialSelectedPlayerId,
  onSendMessage,
  onMarkThreadRead,
}) => {
  const isManager = currentUser.role === 'manager';
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const playerList = useMemo(
    () =>
      members
        .filter((m) => m.role === 'player' && m.status !== 'rejected')
        .sort((a, b) => a.name.localeCompare(b.name)),
    [members]
  );

  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(() => {
    if (!isManager) return currentUser.id;
    if (initialSelectedPlayerId) return initialSelectedPlayerId;
    return playerList[0]?.id || '';
  });

  const [tagFilter, setTagFilter] = useState<'All' | ChatTag>('All');
  const [composeTag, setComposeTag] = useState<ChatTag>('General');
  const [draft, setDraft] = useState('');

  useEffect(() => {
    if (isManager && initialSelectedPlayerId) {
      setSelectedPlayerId(initialSelectedPlayerId);
    }
  }, [isManager, initialSelectedPlayerId]);

  const activeThreadPlayerId = isManager ? selectedPlayerId : currentUser.id;
  const activePlayer = playerList.find((p) => p.id === activeThreadPlayerId) || null;
  const managerProfile = members.find((m) => m.role === 'manager') || null;

  useEffect(() => {
    if (activeThreadPlayerId) {
      onMarkThreadRead(activeThreadPlayerId);
    }
  }, [activeThreadPlayerId, messages.length]);

  const threadMessages = useMemo(() => {
    return messages
      .filter((m) => m.playerId === activeThreadPlayerId)
      .filter((m) => (tagFilter === 'All' ? true : m.tag === tagFilter))
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [messages, activeThreadPlayerId, tagFilter]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [threadMessages.length]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !activeThreadPlayerId) return;
    onSendMessage(activeThreadPlayerId, composeTag, text);
    setDraft('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wide text-[#F8FAFC] sm:text-4xl">
            Private 1-to-1 Chat
          </h1>
          <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-[#94A3B8]">
            <Lock className="h-3.5 w-3.5 text-[#C084FC]" />
            Confidential direct channel between each player and the club manager.
          </p>
        </div>
      </div>

      <div
        className={`grid overflow-hidden rounded-2xl border border-[#18284B] bg-[#0B152D] ${
          isManager ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'
        } min-h-[580px]`}
      >
        {/* Manager thread inbox */}
        {isManager && (
          <aside className="border-b border-[#18284B] bg-[#081024] lg:col-span-4 lg:border-b-0 lg:border-r">
            <div className="border-b border-[#18284B] px-4 py-3.5">
              <h2 className="text-xs font-semibold tracking-wider text-[#94A3B8]">
                Squad Threads ({playerList.length})
              </h2>
            </div>

            <div className="max-h-64 divide-y divide-[#111E3A] overflow-y-auto lg:max-h-[540px]">
              {playerList.map((player) => {
                const playerMsgs = messages
                  .filter((m) => m.playerId === player.id)
                  .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
                const latest = playerMsgs[0];
                const unread = playerMsgs.filter((m) => m.senderRole === 'player' && !m.readByManager).length;
                const active = player.id === activeThreadPlayerId;

                return (
                  <button
                    key={player.id}
                    type="button"
                    onClick={() => setSelectedPlayerId(player.id)}
                    className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                      active ? 'bg-[#101E3D]' : 'hover:bg-[#0B152D]'
                    }`}
                  >
                    <Avatar
                      name={player.name}
                      photoDataUrl={player.photoDataUrl}
                      jerseyNumber={player.jerseyNumber}
                      size="sm"
                      ring={active ? 'gold' : 'none'}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-[#F1F5F9]">
                          {player.name}
                        </p>
                        {unread > 0 ? (
                          <span className="shrink-0 font-mono text-[11px] font-bold text-[#EE5C6A] tabular-nums">
                            {unread} new
                          </span>
                        ) : latest ? (
                          <span className="shrink-0 text-[11px] text-[#64748B] tabular-nums">
                            {formatRelativeTime(latest.createdAt)}
                          </span>
                        ) : null}
                      </div>
                      {latest ? (
                        <p className="mt-0.5 truncate text-xs text-[#94A3B8]">
                          <span className={`font-medium ${TAG_TEXT_COLOR[latest.tag]}`}>
                            {latest.tag}
                          </span>{' '}
                          · {latest.text}
                        </p>
                      ) : (
                        <p className="mt-0.5 text-xs text-[#64748B]">No messages yet</p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        )}

        {/* Active Conversation Thread */}
        <section className={`flex flex-col ${isManager ? 'lg:col-span-8' : ''}`}>
          {/* Conversation header */}
          <div className="flex flex-col gap-3 border-b border-[#18284B] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3 min-w-0">
              {isManager && activePlayer ? (
                <>
                  <Avatar
                    name={activePlayer.name}
                    photoDataUrl={activePlayer.photoDataUrl}
                    jerseyNumber={activePlayer.jerseyNumber}
                    size="sm"
                    ring="gold"
                  />
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold text-[#F1F5F9]">
                      {activePlayer.name}
                    </h2>
                    <p className="text-xs text-[#94A3B8] tabular-nums">
                      {activePlayer.position} · #{activePlayer.jerseyNumber}
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <Avatar
                    name={managerProfile?.name || 'Manager'}
                    photoDataUrl={managerProfile?.photoDataUrl}
                    jerseyNumber={0}
                    size="sm"
                    ring="gold"
                  />
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold text-[#F1F5F9]">
                      {managerProfile?.name || 'Club Manager'}
                    </h2>
                    <p className="text-xs text-[#94A3B8]">Private thread · Only visible to you & manager</p>
                  </div>
                </>
              )}
            </div>

            {/* Tag filter controls */}
            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#060D1F] p-1 border border-[#18284B]">
              {(['All', ...CHAT_TAGS] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTagFilter(t)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    tagFilter === t
                      ? 'bg-white text-[#060D1F]'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Messages scroll list */}
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 max-h-[420px]">
            {threadMessages.length === 0 ? (
              <div className="flex h-full min-h-[240px] flex-col items-center justify-center text-center">
                <p className="text-sm text-[#94A3B8]">
                  {tagFilter === 'All'
                    ? 'No messages in this private conversation yet.'
                    : `No messages tagged "${tagFilter}" yet.`}
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Pick a tag below (Problem, Plan, Fitness, or General) to start.
                </p>
              </div>
            ) : (
              threadMessages.map((msg) => {
                const mine = msg.senderId === currentUser.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                  >
                    <div className="mb-1 flex items-center gap-2 text-[11px] text-[#64748B] tabular-nums">
                      <span className={`font-semibold ${TAG_TEXT_COLOR[msg.tag]}`}>{msg.tag}</span>
                      <span aria-hidden="true">·</span>
                      <span>{mine ? 'You' : msg.senderRole === 'manager' ? 'Manager' : activePlayer?.name || 'Player'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeTime(msg.createdAt)}</span>
                    </div>

                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed sm:max-w-[72%] ${
                        mine
                          ? 'bg-[#182B54] text-[#F8FAFC] border border-[#2B4680]'
                          : 'bg-[#060D1F] text-[#E2E8F0] border border-[#18284B]'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSend}
            className="border-t border-[#18284B] bg-[#081024] p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium text-[#94A3B8]">Message tag:</span>
              {CHAT_TAGS.map((tag) => {
                const active = composeTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setComposeTag(tag)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? TAG_ACTIVE_BUTTON[tag]
                        : 'border-[#1E315C] bg-[#060D1F] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Send a private "${composeTag}" message...`}
                maxLength={600}
                className="flex-1 rounded-lg border border-[#1E315C] bg-[#060D1F] px-4 py-2.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!draft.trim() || !activeThreadPlayerId}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[#060D1F] transition-colors hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
              >
                <Send className="h-4 w-4" />
                Send
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};
