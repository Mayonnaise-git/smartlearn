'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { UserRole } from '@/types';
import { cn } from '@/lib/utils';
import { SimulationBar } from './SimulationBar';
import { NotificationDropdown } from './NotificationDropdown';
import { PixelCharacter, CharacterConfig } from '@/components/character/PixelCharacter';
import { useProfile } from '@/hooks/useProfile';

export interface NavbarProps {
  role?: UserRole;
  userName?: string;
  avatarUrl?: string;
}

export function Navbar({ role = 'student', userName = 'Adventurer', avatarUrl }: NavbarProps) {
  const pathname = usePathname();
  const { profile } = useProfile();
  const [characterConfig, setCharacterConfig] = useState<CharacterConfig | null>(null);

  // Parse character config from avatarUrl if it's a character: URL
  useEffect(() => {
    if (avatarUrl?.startsWith('character:')) {
      try {
        const config = JSON.parse(avatarUrl.replace('character:', ''));
        setCharacterConfig(config);
      } catch {
        // ignore
      }
    }
  }, [avatarUrl]);

  const roleColors: Record<UserRole, { badge: string; text: string }> = {
    student:   { badge: 'text-yellow-300 bg-amber-950/80 border border-amber-500/30', text: 'Student' },
    professor: { badge: 'text-sky-300 bg-sky-950/80 border border-sky-500/30',    text: 'Professor' },
    admin:     { badge: 'text-purple-300 bg-purple-950/80 border border-purple-500/30', text: 'Admin' },
  };

  const portalLabels: Record<UserRole, string> = {
    student:   '▶ Student Quest Portal',
    professor: '▶ Professor Command Ctr',
    admin:     '▶ Admin Hub',
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#1a0f08]/95 backdrop-blur-sm"
      style={{ boxShadow: '0 2px 0 rgba(140,91,50,0.3), 0 4px 16px rgba(0,0,0,0.5)', borderBottom: '2px solid #8c5b32' }}
    >
      <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">

        {/* Brand Logo — pixel style */}
        <Link href={`/${role}`} className="flex items-center gap-2.5 group">
          {/* Pixel logo box */}
          <div
            className="w-9 h-9 bg-[#2a1a0f] flex items-center justify-center transition-all duration-150 group-hover:scale-105"
            style={{ boxShadow: 'inset 0 0 0 2px rgba(251,191,36,0.6), 0 0 12px rgba(251,191,36,0.2)', border: '1px solid #8c5b32' }}
          >
            {/* Pixel sparkle icon: hand-drawn 7×7 */}
            <svg width="18" height="18" viewBox="0 0 7 7" style={{ imageRendering: 'pixelated' }}>
              <rect x="3" y="0" width="1" height="7" fill="#fbbf24"/>
              <rect x="0" y="3" width="7" height="1" fill="#fbbf24"/>
              <rect x="1" y="1" width="1" height="1" fill="#fde68a"/>
              <rect x="5" y="1" width="1" height="1" fill="#fde68a"/>
              <rect x="1" y="5" width="1" height="1" fill="#fde68a"/>
              <rect x="5" y="5" width="1" height="1" fill="#fde68a"/>
              <rect x="3" y="3" width="1" height="1" fill="#fef3c7"/>
            </svg>
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span
                className="text-sm leading-tight text-yellow-300 group-hover:text-white transition-colors"
                style={{
                  fontFamily: "'Press Start 2P', monospace",
                  textShadow: '0 0 12px rgba(251,191,36,0.4)',
                }}
              >
                SmartLearn
              </span>
              <span
                className="text-[7px] px-1.5 py-0.5 text-amber-400 bg-amber-950/80"
                style={{
                  fontFamily: "'Press Start 2P', monospace",
                  boxShadow: 'inset 0 0 0 1px rgba(251,191,36,0.4)',
                }}
              >
                CITCS
              </span>
            </div>
            <span
              className="text-[7px] text-amber-500/60 tracking-wider mt-0.5"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              PLMun Gamified LMS
            </span>
          </div>
        </Link>

        {/* Portal title — pixel tag */}
        <div
          className="hidden md:flex items-center gap-2 px-3 py-2 text-amber-300 bg-[#2a1a0f]"
          style={{
            fontFamily: "'Press Start 2P', monospace",
            fontSize: '7px',
            boxShadow: 'inset 0 0 0 1px rgba(140,91,50,0.4)',
            border: '1px solid #59391f',
          }}
        >
          <span className="w-1.5 h-1.5 bg-yellow-400 animate-pulse" />
          {portalLabels[role]}
        </div>

        {/* Right: Notifications + Profile */}
        <div className="flex items-center gap-3">
          <NotificationDropdown userId={profile?.id} />

          <div className="flex items-center gap-2.5 pl-2 border-l-2 border-amber-900">
            {/* Avatar: crisp 16-bit character portrait or initials */}
            <div
              className="relative w-9 h-9 bg-[#1b3654] flex items-center justify-center text-xs font-bold text-amber-100 overflow-hidden shrink-0"
              style={{ boxShadow: 'inset 0 0 0 2px rgba(251,191,36,0.5)', border: '1px solid #59391f' }}
            >
              {characterConfig ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/character/wardrobe-plmun-bg.webp?v=2"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-40"
                    style={{ imageRendering: 'pixelated' }}
                  />
                  <div className="relative z-10 w-full h-full pt-0.5">
                    <PixelCharacter config={characterConfig} variant="portrait" />
                  </div>
                </>
              ) : avatarUrl && !avatarUrl.startsWith('character:') ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt={userName} className="w-full h-full object-cover" style={{ imageRendering: 'pixelated' }} />
              ) : (
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '7px' }}>
                  {userName.substring(0, 2).toUpperCase()}
                </span>
              )}
            </div>

            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-semibold text-amber-100 max-w-[100px] truncate">{userName}</span>
              <span
                className={cn(
                  'pixel-tag mt-0.5 w-fit',
                  roleColors[role].badge,
                )}
              >
                {roleColors[role].text}
              </span>
            </div>

            <button
              onClick={async () => {
                const { createClient } = await import('@/lib/supabase/client');
                const { clearLocalSimulationCache } = await import('@/lib/data-service');
                clearLocalSimulationCache();
                const supabase = createClient();
                await supabase.auth.signOut();
                window.location.href = '/login';
              }}
              title="Sign Out"
              className="p-1.5 text-amber-500/60 hover:text-rose-400 hover:bg-rose-950/30 transition-colors ml-1"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Pixel bottom border detail */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-amber-500/20 to-transparent" />
      <SimulationBar />
    </header>
  );
}
