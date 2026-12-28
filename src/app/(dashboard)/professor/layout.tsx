'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { useProfile } from '@/hooks/useProfile';

export default function ProfessorLayout({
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
      } else if (profile.role !== 'professor') {
        router.replace(`/${profile.role}`);
      }
    }
  }, [profile, loading, router]);

  const displayName = profile?.display_name ? `Prof. ${profile.display_name}` : 'Faculty Professor';

  return (
    <div className="pixel-portal min-h-screen flex flex-col">
      <Navbar role="professor" userName={displayName} />
      <div className="flex-1 flex max-w-[1500px] w-full mx-auto min-w-0">
        <Sidebar role="professor" />
        <main className="flex-1 min-w-0 p-2.5 pt-16 sm:p-6 sm:pt-6 lg:p-8 overflow-y-auto overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
