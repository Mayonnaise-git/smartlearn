'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Bell,
  Sparkles,
  Zap,
  Award,
  Users,
  AlertTriangle,
  CheckCheck,
  Clock,
  X,
} from 'lucide-react';
import { Notification, NotificationType } from '@/types';
import {
  fetchNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  clearAllNotifications,
} from '@/lib/data-service';
import {
  loadMonitoringNotifications,
  markAllMonitoringNotificationsRead,
  markMonitoringNotificationRead,
} from '@/lib/ai/monitoring-engine';
import { useProfile } from '@/hooks/useProfile';
import { useRealtimeSubscription } from '@/lib/realtime';

export interface NotificationDropdownProps {
  userId?: string;
}

export function NotificationDropdown({ userId }: NotificationDropdownProps) {
  const { profile } = useProfile();
  const isFacultyOrAdmin = profile?.role === 'professor' || profile?.role === 'admin';
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const loadNotifications = useCallback(async () => {
    try {
      const [data, aiAlerts] = await Promise.all([
        fetchNotifications(userId),
        isFacultyOrAdmin ? loadMonitoringNotifications() : Promise.resolve([]),
      ]);
      const mappedAi: Notification[] = aiAlerts.slice(0, 20).map((a) => ({
        id: `ai::${a.id}`,
        recipient_id: userId || 'faculty',
        title: a.title,
        message: `${a.message} — Recommended: ${a.recommendedAction}`,
        notification_type:
          a.severity === 'critical' || a.severity === 'warning'
            ? 'at_risk'
            : a.severity === 'positive'
              ? 'badge'
              : 'system',
        is_read: a.isRead,
        created_at: a.createdAt,
      }));
      const combined = [...mappedAi, ...data].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      setNotifications(combined);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  }, [userId, isFacultyOrAdmin]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useRealtimeSubscription(['NOTIFICATIONS_UPDATED', 'ALL_DATA_CLEARED'], () => {
    loadNotifications();
  });

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleMarkAllRead = async () => {
    try {
      await Promise.all([
        markAllNotificationsAsRead(userId),
        isFacultyOrAdmin ? markAllMonitoringNotificationsRead() : Promise.resolve(),
      ]);
      // Update the visible list immediately after the database update succeeds.
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch (err) {
      console.error('Unable to mark notifications as read:', err);
      // Re-fetch so the UI reflects the actual database state if the update failed.
      await loadNotifications();
    }
  };

  const handleClearAll = async () => {
    try {
      await clearAllNotifications(userId);
      await loadNotifications();
    } catch (err) {
      console.error('Unable to clear notifications:', err);
    }
  };

  const handleItemClick = async (notif: Notification) => {
    // Open the full message for every notification. Mark it read without
    // preventing the detail view if the read-status update temporarily fails.
    setSelectedNotification(notif);
    setIsOpen(false);

    if (!notif.is_read) {
      try {
        if (notif.id.startsWith('ai::')) {
          await markMonitoringNotificationRead(notif.id.slice(4));
        } else {
          await markNotificationAsRead(notif.id);
        }
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
        );
        setSelectedNotification((current) =>
          current?.id === notif.id ? { ...current, is_read: true } : current
        );
      } catch (err) {
        console.error('Unable to mark notification as read:', err);
        await loadNotifications();
      }
    }
  };

  const getIcon = (type: NotificationType) => {
    switch (type) {
      case 'xp':
        return <Zap className="w-4 h-4 text-lime-400" />;
      case 'badge':
        return <Award className="w-4 h-4 text-amber-400" />;
      case 'guild':
        return <Users className="w-4 h-4 text-sky-400" />;
      case 'at_risk':
        return <AlertTriangle className="w-4 h-4 text-rose-400" />;
      default:
        return <Sparkles className="w-4 h-4 text-emerald-400" />;
    }
  };

  const formatTime = (iso: string) => {
    try {
      const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
      if (diff < 60) return 'Just now';
      if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
      if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
      return `${Math.floor(diff / 86400)}d ago`;
    } catch {
      return '';
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        aria-label="Notifications"
        onClick={() => setIsOpen(!isOpen)}
        className={`relative p-2 rounded-xl border transition-all duration-200 ${
          isOpen
            ? 'bg-emerald-900/60 border-emerald-400 text-white shadow-fairy-glow'
            : 'bg-emerald-950/40 border-emerald-900/50 text-emerald-300 hover:text-emerald-100 hover:border-emerald-500/50'
        }`}
        title="View Notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <>
            <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center px-1 rounded-full bg-lime-400 text-[#07130e] text-[10px] font-extrabold shadow-sm ring-2 ring-[#07130e]">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-lime-400 opacity-75 animate-ping" />
          </>
        )}
      </button>

      {/* Popover Dropdown */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-[#081b14] border border-emerald-500/40 shadow-card-glow backdrop-blur-xl z-50 animate-fade-in overflow-hidden">
          {/* Header */}
          <div className="p-3.5 border-b border-emerald-900/70 bg-[#061610] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-lime-400" />
              <span className="text-sm font-bold text-white">Notifications</span>
              {unreadCount > 0 && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-500/40 text-lime-300 font-mono font-bold">
                  {unreadCount} new
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-[11px] text-emerald-400 hover:text-lime-300 flex items-center gap-1 transition-colors"
                  title="Mark all notifications as read"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  onClick={handleClearAll}
                  className="text-[11px] text-rose-400 hover:text-red-300 flex items-center gap-1 transition-colors"
                  title="Clear all notifications"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Clear all</span>
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-emerald-500/70 hover:text-white hover:bg-emerald-900/50 transition-colors"
                title="Close"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* List Content */}
          <div className="max-h-80 overflow-y-auto divide-y divide-emerald-950/80">
            {notifications.length > 0 ? (
              notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => handleItemClick(n)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      handleItemClick(n);
                    }
                  }}
                  className={`p-3.5 transition-colors cursor-pointer flex items-start gap-3 text-left ${
                    n.is_read
                      ? 'bg-[#081b14]/50 hover:bg-emerald-950/40 opacity-80'
                      : 'bg-[#0b241b] hover:bg-[#0e2e23] border-l-2 border-lime-400'
                  }`}
                >
                  <button
                    onClick={async (e) => {
                      e.stopPropagation();
                      try {
                        await deleteNotification(n.id);
                        await loadNotifications();
                      } catch (err) {
                        console.error('Unable to delete notification:', err);
                      }
                    }}
                    className="ml-auto text-rose-400 hover:text-red-300"
                    title="Delete notification"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                  <div className="w-8 h-8 rounded-xl bg-emerald-950/80 border border-emerald-500/30 flex items-center justify-center shrink-0 mt-0.5">
                    {getIcon(n.notification_type)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <h4
                        className={`text-xs font-bold truncate ${
                          n.is_read ? 'text-emerald-200' : 'text-white font-extrabold'
                        }`}
                      >
                        {n.title}
                      </h4>
                      <span className="text-[10px] text-emerald-500/70 shrink-0 flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        {formatTime(n.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-emerald-300/80 leading-relaxed line-clamp-2">
                      {n.message}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center flex flex-col items-center gap-2 text-emerald-500/70">
                <Bell className="w-8 h-8 text-emerald-700/50" />
                <span className="text-xs">No notifications yet</span>
                <span className="text-[10px] text-emerald-600">
                  You are all caught up on your SmartLearn updates!
                </span>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-2 border-t border-emerald-900/70 bg-[#061610] text-center text-[10px] text-emerald-500/70">
            ⚡ Live game updates synchronized in real-time
          </div>
        </div>
      )}

      {/* Full notification detail modal */}
      {selectedNotification && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedNotification(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="notification-detail-title"
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-emerald-500/50 bg-[#081b14] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-emerald-900/70 bg-[#061610] p-4 sm:p-5">
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-950/80">
                  {getIcon(selectedNotification.notification_type)}
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-400">
                    Notification Details
                  </p>
                  <h2 id="notification-detail-title" className="mt-1 break-words text-base font-bold text-white">
                    {selectedNotification.title}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNotification(null)}
                className="shrink-0 rounded-lg p-2 text-emerald-400 transition-colors hover:bg-emerald-900/50 hover:text-white"
                aria-label="Close notification details"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[65vh] overflow-y-auto p-5 sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-400/80">
                <span>From: SmartLearn</span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  {new Date(selectedNotification.created_at).toLocaleString()}
                </span>
              </div>
              <div className="whitespace-pre-wrap break-words text-sm leading-7 text-emerald-50">
                {selectedNotification.message}
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-emerald-900/70 pt-4">
                <span className={`text-[11px] font-semibold ${selectedNotification.is_read ? 'text-emerald-500' : 'text-lime-300'}`}>
                  {selectedNotification.is_read ? 'Read' : 'Unread'}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedNotification(null)}
                  className="rounded-lg border border-emerald-500/40 bg-emerald-900/40 px-4 py-2 text-xs font-bold text-emerald-100 transition-colors hover:bg-emerald-800/60"
                >
                  Close
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
