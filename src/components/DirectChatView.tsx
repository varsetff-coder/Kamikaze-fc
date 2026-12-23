import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Lock, Search, Send, Trash2 } from 'lucide-react';
import { DirectMessage, MemberProfile } from '../types';
import { formatRelativeTime } from '../utils/storage';
import { Avatar } from './Avatar';

interface DirectChatViewProps {
  currentUser: MemberProfile;
  isManager: boolean;
  members: MemberProfile[];
  messages: DirectMessage[];
  initialSelectedPeerId?: string | null;
  onClearSelectedPeer?: () => void;
  onSendMessage: (recipient: MemberProfile, text: string) => Promise<void>;
  onMarkThreadRead: (peerId: string) => void;
  onDeleteMessage: (msgId: string) => Promise<void>;
}

export const DirectChatView: React.FC<DirectChatViewProps> = ({
  currentUser,
  isManager,
  members,
  messages,
  initialSelectedPeerId,
  onClearSelectedPeer,
  onSendMessage,
  onMarkThreadRead,
  onDeleteMessage,
}) => {
  const [search, setSearch] = useState('');
  const [selectedPeerId, setSelectedPeerId] = useState<string | null>(
    initialSelectedPeerId || null
  );
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(initialSelectedPeerId));
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialSelectedPeerId) {
      setSelectedPeerId(initialSelectedPeerId);
      setMobileShowThread(true);
      onClearSelectedPeer?.();
    }
  }, [initialSelectedPeerId, onClearSelectedPeer]);

  const peerList = useMemo(() => {
    const q = search.trim().toLowerCase();
    const others = members.filter(
      (m) => m.id !== currentUser.id && m.status === 'approved'
    );

    const enriched = others.map((peer) => {
      const peerMsgs = messages.filter(
        (msg) =>
          (msg.senderId === peer.id && msg.recipientId === currentUser.id) ||
          (msg.senderId === currentUser.id && msg.recipientId === peer.id)
      );
      peerMsgs.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      const unread = peerMsgs.filter(
        (msg) => msg.senderId === peer.id && !msg.readByRecipient
      ).length;
      const latest = peerMsgs[0] || null;
      return { peer, latest, unread };
    });

    enriched.sort((a, b) => {
      if (b.unread !== a.unread) return b.unread - a.unread;
      const tA = a.latest ? new Date(a.latest.createdAt).getTime() : 0;
      const tB = b.latest ? new Date(b.latest.createdAt).getTime() : 0;
      if (tB !== tA) return tB - tA;
      return a.peer.name.localeCompare(b.peer.name);
    });

    if (!q) return enriched;
    return enriched.filter(
      ({ peer }) =>
        peer.name.toLowerCase().includes(q) ||
        peer.position.toLowerCase().includes(q) ||
        String(peer.jerseyNumber).includes(q)
    );
  }, [members, currentUser.id, messages, search]);

  useEffect(() => {
    if (!selectedPeerId && peerList.length > 0 && window.innerWidth >= 1024) {
      setSelectedPeerId(peerList[0].peer.id);
    }
  }, [selectedPeerId, peerList]);

  const activePeer =
    members.find((m) => m.id === selectedPeerId && m.id !== currentUser.id) || null;

  const threadMessages = useMemo(() => {
    if (!activePeer) return [];
    return messages
      .filter(
        (msg) =>
          (msg.senderId === activePeer.id && msg.recipientId === currentUser.id) ||
          (msg.senderId === currentUser.id && msg.recipientId === activePeer.id)
      )
      .sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
  }, [messages, activePeer, currentUser.id]);

  useEffect(() => {
    if (activePeer && (mobileShowThread || window.innerWidth >= 1024)) {
      onMarkThreadRead(activePeer.id);
    }
  }, [activePeer?.id, threadMessages.length, mobileShowThread]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [threadMessages.length, activePeer?.id]);

  const handleSelectPeer = (peerId: string) => {
    setSelectedPeerId(peerId);
    setMobileShowThread(true);
    onMarkThreadRead(peerId);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !activePeer || sending) return;
    setSending(true);
    try {
      await onSendMessage(activePeer, text);
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-wide text-[#F8FAFC] sm:text-4xl">
          Direct Messages
        </h1>
        <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-[#94A3B8]">
          <Lock className="h-3.5 w-3.5 text-[#C084FC]" />
          Private 1-to-1 chat between squad teammates.
        </p>
      </div>

      <div className="grid min-h-[540px] grid-cols-1 overflow-hidden rounded-2xl border border-[#18284B] bg-[#0B152D] lg:grid-cols-12">
        {/* Teammates List */}
        <aside
          className={`flex flex-col border-b border-[#18284B] bg-[#081024] lg:col-span-4 lg:border-b-0 lg:border-r ${
            mobileShowThread ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="border-b border-[#18284B] p-3">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search teammates..."
                className="w-full rounded-lg border border-[#18284B] bg-[#060D1F] py-2 pl-8 pr-3 text-xs text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
              />
            </label>
          </div>

          <div className="max-h-[480px] flex-1 divide-y divide-[#111E3A] overflow-y-auto">
            {peerList.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-[#64748B]">
                No approved teammates found.
              </p>
            ) : (
              peerList.map(({ peer, latest, unread }) => {
                const active = peer.id === activePeer?.id;
                return (
                  <button
                    key={peer.id}
                    type="button"
                    onClick={() => handleSelectPeer(peer.id)}
                    className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                      active ? 'bg-[#101E3D]' : 'hover:bg-[#0B152D]'
                    }`}
                  >
                    <Avatar
                      name={peer.name}
                      photoDataUrl={peer.photoDataUrl}
                      jerseyNumber={peer.jerseyNumber}
                      size="sm"
                      ring={unread > 0 ? 'crimson' : active ? 'gold' : 'none'}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-[#F1F5F9]">
                          {peer.name}
                        </p>
                        {unread > 0 ? (
                          <span className="shrink-0 rounded-full bg-[#C42838] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums">
                            {unread}
                          </span>
                        ) : latest ? (
                          <span className="shrink-0 text-[11px] text-[#64748B] tabular-nums">
                            {formatRelativeTime(latest.createdAt)}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[#94A3B8]">
                        {latest
                          ? `${latest.senderId === currentUser.id ? 'You: ' : ''}${latest.text}`
                          : `${peer.role === 'manager' ? 'Manager' : peer.positionGroup} · #${peer.jerseyNumber}`}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Active Conversation */}
        <section
          className={`flex flex-col lg:col-span-8 ${
            mobileShowThread ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {activePeer ? (
            <>
              <div className="flex items-center gap-3 border-b border-[#18284B] px-4 py-3.5 sm:px-5">
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E315C] bg-[#060D1F] text-[#CBD5E1] lg:hidden"
                  aria-label="Back to teammates"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <Avatar
                  name={activePeer.name}
                  photoDataUrl={activePeer.photoDataUrl}
                  jerseyNumber={activePeer.jerseyNumber}
                  size="sm"
                  ring="gold"
                />
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold text-[#F1F5F9]">
                    {activePeer.name}
                  </h2>
                  <p className="text-xs text-[#94A3B8] tabular-nums">
                    {activePeer.role === 'manager' ? 'Club Manager' : activePeer.position} · #
                    {activePeer.jerseyNumber}
                  </p>
                </div>
              </div>

              <div className="max-h-[420px] flex-1 space-y-3.5 overflow-y-auto px-4 py-5 sm:px-5">
                {threadMessages.length === 0 ? (
                  <div className="flex h-full min-h-[240px] flex-col items-center justify-center text-center">
                    <p className="text-sm text-[#94A3B8]">
                      Start a private conversation with {activePeer.name}.
                    </p>
                    <p className="mt-1 text-xs text-[#64748B]">
                      Only you and {activePeer.name} can read these messages.
                    </p>
                  </div>
                ) : (
                  threadMessages.map((msg) => {
                    const mine = msg.senderId === currentUser.id;
                    const canDelete = mine || isManager;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                      >
                        <div className="mb-1 flex items-center gap-2 text-[11px] text-[#64748B] tabular-nums">
                          <span>{mine ? 'You' : activePeer.name}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatRelativeTime(msg.createdAt)}</span>
                          {mine && msg.readByRecipient && (
                            <span className="text-[#C084FC]">Seen</span>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onDeleteMessage(msg.id)}
                              className="text-[#64748B] hover:text-[#EE5C6A]"
                              aria-label="Delete message"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed sm:max-w-[72%] ${
                            mine
                              ? 'border border-[#2B4680] bg-[#182B54] text-[#F8FAFC]'
                              : 'border border-[#18284B] bg-[#060D1F] text-[#E2E8F0]'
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

              <form
                onSubmit={handleSend}
                className="flex items-center gap-2 border-t border-[#18284B] bg-[#081024] p-3.5 sm:p-4"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message ${activePeer.name}...`}
                  maxLength={600}
                  className="flex-1 rounded-lg border border-[#1E315C] bg-[#060D1F] px-4 py-2.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[#060D1F] hover:bg-[#F1F5F9] disabled:opacity-50 whitespace-nowrap"
                >
                  <Send className="h-4 w-4" />
                  Send
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
              <p className="text-sm font-medium text-[#CBD5E1]">Select a teammate to start chatting</p>
              <p className="mt-1 text-xs text-[#64748B]">
                Messages are private between the two of you.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
