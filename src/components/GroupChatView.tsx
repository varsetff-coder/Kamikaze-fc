import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, Send, Trash2 } from 'lucide-react';
import { ChatTag, GroupChatMessage, MemberProfile } from '../types';
import { formatRelativeTime } from '../utils/storage';
import { Avatar } from './Avatar';

interface GroupChatViewProps {
  currentUser: MemberProfile;
  isManager: boolean;
  messages: GroupChatMessage[];
  initialMentionText?: string | null;
  onClearMention?: () => void;
  onRefresh: () => void;
  onSend: (tag: ChatTag, text: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const TAGS: ChatTag[] = ['General', 'Plan', 'Fitness', 'Problem'];

const TAG_TEXT: Record<ChatTag, string> = {
  General: 'text-[#94A3B8]',
  Plan: 'text-[#C084FC]',
  Fitness: 'text-emerald-400',
  Problem: 'text-[#EE5C6A]',
};

const TAG_ACTIVE: Record<ChatTag, string> = {
  General: 'bg-[#233B6E] text-[#F1F5F9] border-[#233B6E]',
  Plan: 'bg-white text-[#060D1F] border-[#A855F7]',
  Fitness: 'bg-emerald-600 text-white border-emerald-600',
  Problem: 'bg-[#C42838] text-white border-[#C42838]',
};

export const GroupChatView: React.FC<GroupChatViewProps> = ({
  currentUser,
  isManager,
  messages,
  initialMentionText,
  onClearMention,
  onRefresh,
  onSend,
  onDelete,
}) => {
  const [filter, setFilter] = useState<'All' | ChatTag>('All');
  const [tag, setTag] = useState<ChatTag>('General');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialMentionText) {
      setDraft(`@${initialMentionText} `);
      onClearMention?.();
    }
  }, [initialMentionText, onClearMention]);

  const visible = useMemo(
    () => (filter === 'All' ? messages : messages.filter((m) => m.tag === filter)),
    [messages, filter]
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [visible.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      await onSend(tag, text);
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold tracking-wide text-[#F8FAFC]">
          Club Group Chat
        </h1>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-lg border border-[#18284B] bg-[#0B152D] p-1">
            {(['All', ...TAGS] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilter(t)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  filter === t
                    ? 'bg-white text-[#060D1F]'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#18284B] bg-[#0B152D] text-[#94A3B8] hover:border-[#A855F7] hover:text-[#F1F5F9]"
            aria-label="Refresh messages"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-col overflow-hidden rounded-2xl border border-[#18284B] bg-[#0B152D] min-h-[520px]">
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-5 max-h-[440px]">
          {visible.length === 0 ? (
            <div className="flex min-h-[260px] items-center justify-center text-sm text-[#64748B]">
              No messages yet.
            </div>
          ) : (
            visible.map((msg) => {
              const mine = msg.senderId === currentUser.id;
              const canDelete = isManager || mine;
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2.5 ${mine ? 'flex-row-reverse' : ''}`}
                >
                  <Avatar
                    name={msg.senderName}
                    photoDataUrl={msg.senderPhoto}
                    jerseyNumber={msg.senderJersey}
                    size="xs"
                    ring={msg.senderRole === 'manager' ? 'gold' : 'none'}
                  />
                  <div className={`flex max-w-[82%] flex-col sm:max-w-[70%] ${mine ? 'items-end' : 'items-start'}`}>
                    <div className="mb-1 flex items-center gap-2 text-[11px] text-[#64748B] tabular-nums">
                      <span className="font-semibold text-[#CBD5E1]">
                        {msg.senderRole === 'manager' ? 'Manager' : msg.senderName}
                      </span>
                      <span className={`font-medium ${TAG_TEXT[msg.tag]}`}>{msg.tag}</span>
                      <span>{formatRelativeTime(msg.createdAt)}</span>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(msg.id)}
                          className="text-[#64748B] hover:text-[#EE5C6A]"
                          aria-label="Delete message"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                    <div
                      className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                        mine
                          ? 'border border-[#2B4680] bg-[#182B54] text-[#F8FAFC]'
                          : msg.senderRole === 'manager'
                          ? 'border border-[#A855F7]/40 bg-[#141E36] text-[#F8FAFC]'
                          : 'border border-[#18284B] bg-[#060D1F] text-[#E2E8F0]'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-2.5 border-t border-[#18284B] bg-[#081024] p-4"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {TAGS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTag(t)}
                className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  tag === t
                    ? TAG_ACTIVE[t]
                    : 'border-[#1E315C] bg-[#060D1F] text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write a message to the squad..."
              maxLength={500}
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
          </div>
        </form>
      </div>
    </div>
  );
};
