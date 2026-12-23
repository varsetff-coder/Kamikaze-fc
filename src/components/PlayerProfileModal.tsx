import React from 'react';
import { CalendarDays, MessageSquare, Phone, Shirt, User, X } from 'lucide-react';
import { MemberProfile } from '../types';
import { formatMatchDate } from '../utils/storage';
import { Avatar } from './Avatar';

interface PlayerProfileModalProps {
  member: MemberProfile;
  showContact: boolean;
  onClose: () => void;
  onMessage: () => void;
}

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({
  member,
  showContact,
  onClose,
  onMessage,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-[#1E315C] bg-[#0B152D] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3.5 min-w-0">
            <Avatar
              name={member.name}
              photoDataUrl={member.photoDataUrl}
              jerseyNumber={member.jerseyNumber}
              size="lg"
              ring="gold"
            />
            <div className="min-w-0">
              <h2 className="truncate font-display text-2xl font-bold text-[#F8FAFC]">
                {member.name}
              </h2>
              <p className="text-xs font-semibold text-[#C084FC]">{member.position}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#94A3B8] hover:text-[#F1F5F9]"
            aria-label="Close profile"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl border border-[#18284B] bg-[#060D1F] p-3">
            <span className="inline-flex items-center gap-1 text-[#94A3B8]">
              <Shirt className="h-3.5 w-3.5 text-[#C084FC]" />
              Jersey #
            </span>
            <p className="mt-1 font-display text-xl font-bold text-[#F8FAFC] tabular-nums">
              #{member.jerseyNumber}
            </p>
          </div>
          <div className="rounded-xl border border-[#18284B] bg-[#060D1F] p-3">
            <span className="inline-flex items-center gap-1 text-[#94A3B8]">
              <User className="h-3.5 w-3.5 text-[#C084FC]" />
              Age
            </span>
            <p className="mt-1 font-display text-xl font-bold text-[#F8FAFC] tabular-nums">
              {member.age}
            </p>
          </div>
        </div>

        <div className="mt-2.5 space-y-2 rounded-xl border border-[#18284B] bg-[#060D1F] p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#94A3B8]">Position Group</span>
            <span className="font-semibold text-[#C084FC]">{member.positionGroup}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[#94A3B8]">
              <CalendarDays className="h-3.5 w-3.5 text-[#C084FC]" />
              Joined
            </span>
            <span className="text-[#CBD5E1] tabular-nums">{formatMatchDate(member.joinedAt)}</span>
          </div>
          {showContact && member.phone && (
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[#94A3B8]">
                <Phone className="h-3.5 w-3.5 text-[#C084FC]" />
                Phone
              </span>
              <a
                href={`tel:${member.phone.replace(/[^\d+]/g, '')}`}
                className="font-medium text-[#C084FC] tabular-nums hover:underline"
              >
                {member.phone}
              </a>
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center gap-2">
          <button
            type="button"
            onClick={onMessage}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[#060D1F] hover:bg-[#F1F5F9]"
          >
            <MessageSquare className="h-4 w-4" />
            Message
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#1E315C] px-4 py-2.5 text-sm font-medium text-[#CBD5E1] hover:border-[#2B4680]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
