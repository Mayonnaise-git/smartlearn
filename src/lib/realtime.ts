'use client';

import { useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';

export type RealtimeEventType =
  | 'ALL_DATA_CLEARED'
  | 'SUBJECTS_UPDATED'
  | 'QUESTS_UPDATED'
  | 'SUBMISSIONS_UPDATED'
  | 'XP_UPDATED'
  | 'USERS_UPDATED'
  | 'AT_RISK_UPDATED'
  | 'NOTIFICATIONS_UPDATED'
  | '*';

export interface RealtimeMessage {
  type: RealtimeEventType;
  payload?: any;
  timestamp: number;
  senderPortal?: string;
}

// Global cross-tab BroadcastChannel
const CHANNEL_NAME = 'smartlearn_realtime_bus';
let broadcastChannel: BroadcastChannel | null = null;

function getBroadcastChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined') return null;
  if (!broadcastChannel && 'BroadcastChannel' in window) {
    try {
      broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
    } catch (e) {
      console.warn('BroadcastChannel error:', e);
    }
  }
  return broadcastChannel;
}

/**
 * Broadcast an event to all open browser windows, tabs, and portals in real-time.
 */
export function broadcastRealtimeEvent(type: RealtimeEventType, payload?: any) {
  if (typeof window === 'undefined') return;

  const message: RealtimeMessage = {
    type,
    payload,
    timestamp: Date.now(),
  };

  // 1. Send via BroadcastChannel (instant for open tabs)
  const channel = getBroadcastChannel();
  if (channel) {
    try {
      channel.postMessage(message);
    } catch (e) {
      console.warn('Broadcast error:', e);
    }
  }

  // 2. Also trigger localStorage event for fallback cross-tab reactivity
  try {
    localStorage.setItem('smartlearn_last_event', JSON.stringify(message));
  } catch (e) {
    // ignore
  }

  // 3. Dispatch to window so same-tab components get notified
  window.dispatchEvent(new CustomEvent('smartlearn_local_event', { detail: message }));
}

/**
 * React hook to listen for real-time changes across all portals.
 */
export function useRealtimeSubscription(
  filterTypes: RealtimeEventType[] | RealtimeEventType,
  onEvent: (msg: RealtimeMessage) => void
) {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const targetTypes = Array.isArray(filterTypes) ? filterTypes : [filterTypes];

    const handleMessage = (msg: RealtimeMessage) => {
      if (
        targetTypes.includes('*') ||
        targetTypes.includes(msg.type) ||
        msg.type === 'ALL_DATA_CLEARED'
      ) {
        onEvent(msg);
      }
    };

    // 1. Listen on BroadcastChannel
    const bc = getBroadcastChannel();
    const handleBcMessage = (event: MessageEvent<RealtimeMessage>) => {
      if (event.data) {
        handleMessage(event.data);
      }
    };
    if (bc) {
      bc.addEventListener('message', handleBcMessage);
    }

    // 2. Listen on window custom event (same tab)
    const handleLocalEvent = (e: Event) => {
      const custom = e as CustomEvent<RealtimeMessage>;
      if (custom.detail) {
        handleMessage(custom.detail);
      }
    };
    window.addEventListener('smartlearn_local_event', handleLocalEvent);

    // 3. Listen on storage event (cross-tab fallback)
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'smartlearn_last_event' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as RealtimeMessage;
          handleMessage(parsed);
        } catch (err) {
          // ignore
        }
      }
    };
    window.addEventListener('storage', handleStorage);

    // 4. Also listen to Supabase Postgres Changes if Supabase is connected
    let supabaseSubscription: any = null;
    try {
      const supabase = createClient();
      supabaseSubscription = supabase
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
            else if (table === 'xp_transactions') mappedType = 'XP_UPDATED';
            else if (table === 'notifications') mappedType = 'NOTIFICATIONS_UPDATED';

            handleMessage({
              type: mappedType,
              payload: payload,
              timestamp: Date.now(),
            });
          }
        )
        .subscribe();
    } catch (e) {
      console.warn('Supabase realtime subscription failed:', e);
    }

    return () => {
      if (bc) {
        bc.removeEventListener('message', handleBcMessage);
      }
      window.removeEventListener('smartlearn_local_event', handleLocalEvent);
      window.removeEventListener('storage', handleStorage);
      if (supabaseSubscription) {
        try {
          supabaseSubscription.unsubscribe();
        } catch (e) {
          // ignore
        }
      }
    };
  }, [filterTypes, onEvent]);
}
