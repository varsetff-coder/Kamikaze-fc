import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCheck,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AppNotification } from '../types';
import { formatRelativeTime } from '../utils/storage';

interface NotificationBellProps {
  notifications: AppNotification[];
  permission: NotificationPermission | 'unsupported';
  soundEnabled: boolean;
  onEnablePhoneNotifications: () => Promise<void>;
  onTestNotification: () => Promise<void>;
  onToggleSound: () => void;
  onOpenNotification: (item: AppNotification) => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({
  notifications,
  permission,
  soundEnabled,
  onEnablePhoneNotifications,
  onTestNotification,
  onToggleSound,
  onOpenNotification,
  onMarkAllRead,
  onClearAll,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#1E315C] bg-[#0B152D] text-[#CBD5E1] transition-colors hover:border-[#A855F7] hover:text-[#C084FC]"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C42838] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed left-3 right-3 top-16 z-50 overflow-hidden rounded-2xl border border-[#1E315C] bg-[#0B152D] shadow-2xl sm:absolute sm:left-auto sm:right-0 sm:top-11 sm:w-88">
          <div className="flex items-center justify-between border-b border-[#18284B] bg-[#081024] px-4 py-3">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">
              Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleSound}
                className="rounded-md p-1 text-[#94A3B8] hover:bg-[#101E3D] hover:text-[#C084FC]"
                title={soundEnabled ? 'Mute alert sound' : 'Turn on alert sound'}
                aria-label={soundEnabled ? 'Mute alert sound' : 'Turn on alert sound'}
              >
                {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              </button>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#C084FC] hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Read all
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-[#94A3B8] hover:text-[#F1F5F9]"
                aria-label="Close notifications"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Phone Notification Control */}
          <div className="space-y-2 border-b border-[#18284B] bg-[#081024]/70 px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#F1F5F9]">Phone Alerts</p>
                <p className="text-[11px] text-[#94A3B8]">
                  {permission === 'granted'
                    ? 'Active for news & match updates'
                    : permission === 'denied'
                    ? 'Blocked in browser settings'
                    : permission === 'unsupported'
                    ? 'In-app alerts only on this browser'
                    : 'Get news & match alerts on your phone'}
                </p>
              </div>
              {permission === 'granted' ? (
                <button
                  type="button"
                  onClick={() => void onTestNotification()}
                  className="shrink-0 rounded-lg border border-[#A855F7]/40 bg-[#A855F7]/15 px-2.5 py-1.5 text-[11px] font-semibold text-[#C084FC] hover:bg-[#A855F7]/25"
                >
                  Test
                </button>
              ) : permission === 'default' ? (
                <button
                  type="button"
                  onClick={() => void onEnablePhoneNotifications()}
                  className="shrink-0 rounded-lg bg-white px-3 py-1.5 text-[11px] font-semibold text-[#060D1F] hover:bg-[#F1F5F9]"
                >
                  Enable
                </button>
              ) : (
                <BellOff className="h-4 w-4 shrink-0 text-[#64748B]" />
              )}
            </div>
          </div>

          {/* Notification Feed */}
          <div className="max-h-72 divide-y divide-[#111E3A] overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-[#64748B]">
                No notifications yet. New club news &amp; match updates will appear here.
              </p>
            ) : (
              notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onOpenNotification(item);
                    setOpen(false);
                  }}
                  className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-[#101E3D] ${
                    item.read ? 'opacity-75' : 'bg-[#101E3D]/55'
                  }`}
                >
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      item.read ? 'bg-transparent' : 'bg-[#EE5C6A]'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-[#F1F5F9]">
                        {item.title}
                      </p>
                      <span className="shrink-0 text-[10px] text-[#64748B] tabular-nums">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-[#94A3B8]">{item.body}</p>
                  </div>
                </button>
              ))
            )}
          </div>

          {notifications.length > 0 && (
            <div className="flex justify-end border-t border-[#18284B] bg-[#081024] px-4 py-2">
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8] hover:text-[#EE5C6A]"
              >
                <Trash2 className="h-3 w-3" />
                Clear all
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
