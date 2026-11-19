'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Profile } from '@/types';

type ProfileSnapshot = { profile: Profile | null; loading: boolean };

// Share one profile request across the portal layout, Navbar, and page components.
// This prevents each component from briefly rendering its own fallback profile
// (for example, "Adventurer") during client-side navigation.
let cachedSnapshot: ProfileSnapshot = { profile: null, loading: true };
let profileRequest: Promise<void> | null = null;
let authSubscription: { unsubscribe: () => void } | null = null;
const listeners = new Set<(snapshot: ProfileSnapshot) => void>();

function publish(next: ProfileSnapshot) {
  cachedSnapshot = next;
  listeners.forEach((listener) => listener(cachedSnapshot));
}

// Keep the shared profile cache in sync after the student edits their character/profile.
export function updateCachedProfile(updates: Partial<Profile>) {
  const currentProfile = cachedSnapshot.profile;
  if (!currentProfile) return;

  publish({
    profile: { ...currentProfile, ...updates },
    loading: false,
  });
}

async function loadProfile() {
  if (profileRequest) return profileRequest;

  profileRequest = (async () => {
    const supabase = createClient();
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;

      if (!user) {
        publish({ profile: null, loading: false });
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (data && !error) {
        publish({ profile: data as Profile, loading: false });
        return;
      }

      // Restricted fallback is only used after the profile lookup completes.
      // Never trust user_metadata to grant elevated roles.
      const metaName = user.user_metadata?.display_name || user.email?.split('@')[0] || 'Student';
      publish({
        profile: {
          id: user.id,
          email: user.email || '',
          role: 'student',
          display_name: metaName,
          avatar_url: null,
          created_at: user.created_at,
        },
        loading: false,
      });
    } catch (err) {
      console.error('Error fetching profile:', err);
      publish({ profile: null, loading: false });
    }
  })().finally(() => {
    profileRequest = null;
  });

  return profileRequest;
}

function ensureAuthListener() {
  if (authSubscription || typeof window === 'undefined') return;
  const supabase = createClient();
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT' || !session?.user) {
      publish({ profile: null, loading: false });
      return;
    }
    // Supabase can emit SIGNED_IN again when an existing session is restored
    // as the user returns to a backgrounded tab. Do not clear the Student portal
    // for the same account: refresh the profile in the background instead.
    // Only show the loading screen when the active account actually changes.
    if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
      const sameUser = cachedSnapshot.profile?.id === session.user.id;
      if (!sameUser) {
        publish({ profile: null, loading: true });
      }
      void loadProfile();
    }
  });
  authSubscription = data.subscription;
}

export function useProfile() {
  const [snapshot, setSnapshot] = useState<ProfileSnapshot>(cachedSnapshot);

  useEffect(() => {
    const listener = (next: ProfileSnapshot) => setSnapshot(next);
    listeners.add(listener);
    setSnapshot(cachedSnapshot);
    ensureAuthListener();
    if (cachedSnapshot.loading || (!cachedSnapshot.profile && !profileRequest)) {
      void loadProfile();
    }
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return snapshot;
}
