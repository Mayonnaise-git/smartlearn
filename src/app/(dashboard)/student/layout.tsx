'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { useProfile } from '@/hooks/useProfile';
import {
  AdventureFullscreenProvider,
  useAdventureFullscreen,
} from '@/contexts/AdventureFullscreenContext';

function StudentLayoutShell({
  displayName,
  avatarUrl,
  children,
}: {
  displayName: string;
  avatarUrl?: string;
  children: React.ReactNode;
}) {
  const { isFullscreenGame } = useAdventureFullscreen();

  // Keep the exact same DOM depth around `{children}` so toggling `isFullscreenGame`
  // NEVER unmounts the page component (preserving `activeScenarioId` and game state),
  // while completely unmounting `<Navbar />` and `<Sidebar />` from the DOM!
  return (
    <div
      className={
        isFullscreenGame
          ? 'pixel-portal flex h-screen h-[100dvh] w-full flex-col overflow-hidden bg-[#050b08]'
          : 'pixel-portal min-h-screen flex flex-col'
      }
    >
      {!isFullscreenGame && (
        <Navbar role="student" userName={displayName} avatarUrl={avatarUrl} />
      )}
      <div
        className={
          isFullscreenGame
            ? 'flex-1 flex min-h-0 w-full min-w-0 overflow-hidden'
            : 'flex-1 flex max-w-[1500px] w-full mx-auto min-w-0'
        }
      >
        {!isFullscreenGame && <Sidebar role="student" />}
        <main
          className={
            isFullscreenGame
              ? 'flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden p-1.5 sm:p-2.5'
              : 'flex-1 min-w-0 p-2.5 pt-16 sm:p-6 sm:pt-6 lg:p-8 overflow-y-auto overflow-x-hidden'
          }
        >
          {children}
        </main>
      </div>
    </div>
  );
}

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile, loading } = useProfile();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!profile) {
        router.replace('/login');
      } else if (profile.role !== 'student') {
        router.replace(`/${profile.role}`);
      }
    }
  }, [profile, loading, router]);

  // Do not mount a destination page until the shared profile has resolved.
  // This prevents a brief default/Adventure UI from appearing during navigation.
  if (loading || !profile || profile.role !== 'student') {
    return (
      <div className="pixel-portal min-h-screen flex items-center justify-center bg-[#100b08] p-6" aria-busy="true">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-8 w-8 border-2 border-amber-500/30 border-t-amber-400 rounded-full animate-spin" />
          <p className="text-xs tracking-widest text-amber-300" style={{ fontFamily: "'Press Start 2P', monospace" }}>LOADING STUDENT PORTAL...</p>
        </div>
      </div>
    );
  }

  const displayName = profile.display_name || profile.email?.split('@')[0] || 'Student';

  return (
    <AdventureFullscreenProvider>
      <StudentLayoutShell
        displayName={displayName}
        avatarUrl={profile.avatar_url || undefined}
      >
        {children}
      </StudentLayoutShell>
    </AdventureFullscreenProvider>
  );
}
