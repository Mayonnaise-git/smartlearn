'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Profile, UserRole } from '@/types';

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();

    async function loadProfile() {
      try {
        const { data: { user } } = await supabase.auth.getUser();

        if (user) {
          // 1. Fetch from profiles table
          const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .maybeSingle();

          if (data && !error) {
            setProfile(data as Profile);
          } else {
            // Fallback from auth user metadata if profile table is still syncing
            const metaName = user.user_metadata?.display_name || user.email?.split('@')[0] || 'Adventurer';
            const metaRole = (user.user_metadata?.role as UserRole) || 'student';
            setProfile({
              id: user.id,
              email: user.email || '',
              role: metaRole,
              display_name: metaName,
              avatar_url: null,
              created_at: user.created_at,
            });
          }
        } else {
          // When logged out, profile is strictly null
          setProfile(null);
        }
      } catch (err) {
        console.error('Error fetching profile:', err);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    }

    loadProfile();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        loadProfile();
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  return { profile, loading };
}
