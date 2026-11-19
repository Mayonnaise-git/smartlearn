'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { useProfile } from '@/hooks/useProfile';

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

  const displayName = profile?.display_name || 'Adventurer';

  return (
    <div className="pixel-portal min-h-screen flex flex-col">
      <Navbar role="student" userName={displayName} avatarUrl={profile?.avatar_url || undefined} />
      <div className="flex-1 flex max-w-[1500px] w-full mx-auto">
        <Sidebar role="student" />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
