'use client';

import { useEffect, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';

export type RealtimeEventType =
  | 'ALL_DATA_CLEARED'
  | 'SUBJECTS_UPDATED'
  | 'QUESTS_UPDATED'
  | 'SUBMISSIONS_UPDATED'
  | 'XP_UPDATED'
  | 'ADVENTURE_PROGRESS_UPDATED'
  | 'USERS_UPDATED'
  | 'ENROLLMENTS_UPDATED'
  | 'GUILDS_UPDATED'
  | 'AT_RISK_UPDATED'
  | 'NOTIFICATIONS_UPDATED'
  | 'EQUIPPED_REWARD_UPDATED'
  | 'SYLLABUS_UPDATED'
  | 'ENTRANCE_PASS_COMPLETED'
  | '*';

export interface RealtimeMessage {
  type: RealtimeEventType;
  payload?: any;
  timestamp: number;
  senderPortal?: string;
}

type RealtimeHandler = (msg: RealtimeMessage) => void;

const CHANNEL_NAME = 'smartlearn_realtime_bus';
let broadcastChannel: BroadcastChannel | null = null;

// One shared Supabase channel for all components in this browser tab.
let supabaseRealtimeStarted = false;

const realtimeSubscribers = new Set<RealtimeHandler>();

function getBroadcastChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined') return null;

  if (!broadcastChannel && 'BroadcastChannel' in window) {
    try {
      broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
    } catch (error) {
      console.warn('BroadcastChannel error:', error);
    }
  }

  return broadcastChannel;
}

function dispatchRealtimeMessage(message: RealtimeMessage) {
  realtimeSubscribers.forEach((handler) => {
    try {
      handler(message);
    } catch (error) {
      console.error('Realtime handler error:', error);
    }
  });
}

function ensureSupabaseRealtimeSubscription() {
  if (typeof window === 'undefined' || supabaseRealtimeStarted) return;

  // Set this before creating the channel so simultaneous component mounts
  // cannot create duplicate subscriptions.
  supabaseRealtimeStarted = true;

  try {
    const supabase = createClient();

    supabase
      .channel('db_realtime_feed')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public' },
        (payload) => {
          const table = payload.table;
          let mappedType: RealtimeEventType = '*';

          if (table === 'subjects') mappedType = 'SUBJECTS_UPDATED';
          else if (table === 'quests') mappedType = 'QUESTS_UPDATED';
          else if (table === 'submissions') mappedType = 'SUBMISSIONS_UPDATED';
          else if (table === 'users' || table === 'profiles') mappedType = 'USERS_UPDATED';
          else if (table === 'enrollments') mappedType = 'ENROLLMENTS_UPDATED';
          else if (table === 'guilds' || table === 'guild_members') mappedType = 'GUILDS_UPDATED';
          else if (table === 'xp_transactions') mappedType = 'XP_UPDATED';
          else if (table === 'student_realm_progress') mappedType = 'ADVENTURE_PROGRESS_UPDATED';
          else if (table === 'notifications') mappedType = 'NOTIFICATIONS_UPDATED';

          dispatchRealtimeMessage({
            type: mappedType,
            payload,
            timestamp: Date.now(),
          });
        }
      )
      .subscribe((status, error) => {
        if (status === 'SUBSCRIBED') {
          console.info('SmartLearn Realtime connected.');
          return;
        }

        if (
          status === 'CHANNEL_ERROR' ||
          status === 'TIMED_OUT' ||
          status === 'CLOSED'
        ) {
          console.warn('SmartLearn Realtime status:', status, error);
          // Keep this as the single shared channel. Supabase manages
          // its channel lifecycle; do not create a duplicate channel here.
        }
      });
  } catch (error) {
    supabaseRealtimeStarted = false;
    console.warn('Supabase realtime subscription failed:', error);
  }
}

/**
 * Broadcast an event to all open browser tabs and components in this tab.
 */
export function broadcastRealtimeEvent(
  type: RealtimeEventType,
  payload?: any
) {
  if (typeof window === 'undefined') return;

  const message: RealtimeMessage = {
    type,
    payload,
    timestamp: Date.now(),
  };

  const channel = getBroadcastChannel();

  if (channel) {
    try {
      channel.postMessage(message);
    } catch (error) {
      console.warn('Broadcast error:', error);
    }
  }

  try {
    localStorage.setItem('smartlearn_last_event', JSON.stringify(message));
  } catch {
    // Ignore unavailable storage.
  }

  window.dispatchEvent(
    new CustomEvent('smartlearn_local_event', { detail: message })
  );
}

/**
 * Listen for application-wide realtime events.
 * Each component registers a handler, while Supabase uses one shared channel.
 */
export function useRealtimeSubscription(
  filterTypes: RealtimeEventType[] | RealtimeEventType,
  onEvent: (msg: RealtimeMessage) => void
) {
  const filterTypesRef = useRef<RealtimeEventType[]>([]);
  const onEventRef = useRef(onEvent);

  // Update current values on every render without recreating listeners.
  filterTypesRef.current = Array.isArray(filterTypes)
    ? filterTypes
    : [filterTypes];
  onEventRef.current = onEvent;

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleMessage: RealtimeHandler = (message) => {
      const targetTypes = filterTypesRef.current;

      if (
        targetTypes.includes('*') ||
        targetTypes.includes(message.type) ||
        message.type === 'ALL_DATA_CLEARED'
      ) {
        onEventRef.current(message);
      }
    };

    realtimeSubscribers.add(handleMessage);
    ensureSupabaseRealtimeSubscription();

    const bc = getBroadcastChannel();
    const handleBcMessage = (event: MessageEvent<RealtimeMessage>) => {
      if (event.data) handleMessage(event.data);
    };

    if (bc) {
      bc.addEventListener('message', handleBcMessage);
    }

    const handleLocalEvent = (event: Event) => {
      const custom = event as CustomEvent<RealtimeMessage>;
      if (custom.detail) handleMessage(custom.detail);
    };

    window.addEventListener('smartlearn_local_event', handleLocalEvent);

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== 'smartlearn_last_event' || !event.newValue) return;

      try {
        handleMessage(JSON.parse(event.newValue) as RealtimeMessage);
      } catch {
        // Ignore malformed storage messages.
      }
    };

    window.addEventListener('storage', handleStorage);

    return () => {
      realtimeSubscribers.delete(handleMessage);

      if (bc) {
        bc.removeEventListener('message', handleBcMessage);
      }

      window.removeEventListener('smartlearn_local_event', handleLocalEvent);
      window.removeEventListener('storage', handleStorage);

      // Intentionally keep the shared Supabase channel alive.
      // Other mounted components may still be using it.
    };
  }, []);
}
