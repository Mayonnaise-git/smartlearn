'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sparkles, LogOut } from 'lucide-react';
import { UserRole } from '@/types';
import { cn } from '@/lib/utils';
import { SimulationBar } from './SimulationBar';

import { NotificationDropdown } from './NotificationDropdown';

export interface NavbarProps {
  role?: UserRole;
  userName?: string;
  avatarUrl?: string;
}

export function Navbar({ role = 'student', userName = 'Adventurer', avatarUrl }: NavbarProps) {
  const pathname = usePathname();

  const roleColors: Record<UserRole, { badge: string; text: string }> = {
    student: { badge: 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300', text: 'Student' },
    professor: { badge: 'bg-sky-950/80 border-sky-500/40 text-sky-300', text: 'Professor' },
    admin: { badge: 'bg-purple-950/80 border-purple-500/40 text-purple-300', text: 'Admin / Dean' },
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-emerald-950/80 bg-[#07130e]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo - Grassy / Fairy game aesthetic */}
        <Link href={`/${role}`} className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 via-emerald-400 to-lime-300 p-[1.5px] shadow-fairy-glow transition-transform group-hover:scale-105">
            <div className="w-full h-full bg-[#081a13] rounded-[10px] flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-emerald-400 group-hover:text-lime-300 transition-colors animate-pulse" />
            </div>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-emerald-300 via-lime-200 to-teal-200 bg-clip-text text-transparent">
                SmartLearn
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/30 text-emerald-400 font-mono font-bold">
                CITCS
              </span>
            </div>
            <span className="text-[10px] text-emerald-500/70 font-medium tracking-wide">PLMun Gamified LMS</span>
          </div>
        </Link>

        {/* Current Active Portal Title */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#081a13] border border-emerald-950/80 text-xs">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-emerald-300 font-semibold">
            {role === 'admin'
              ? 'Dean & Administrator Hub'
              : role === 'professor'
              ? 'Professor Command Center'
              : 'Student Quest Portal'}
          </span>
        </div>

        {/* Right tools: Notifications + Profile */}
        <div className="flex items-center gap-3">
          {/* Notification Popover Dropdown */}
          <NotificationDropdown />

          {/* User Profile Tag & Sign Out */}
          <div className="flex items-center gap-2.5 pl-2 border-l border-emerald-900/60">
            <div className="w-8 h-8 rounded-xl bg-emerald-800/60 border border-emerald-500/40 flex items-center justify-center text-xs font-bold text-emerald-100 uppercase overflow-hidden">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt={userName} className="w-full h-full object-cover" />
              ) : (
                userName.substring(0, 2)
              )}
            </div>
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-semibold text-emerald-100">{userName}</span>
              <span
                className={cn(
                  'text-[10px] px-1.5 py-0.2 rounded border font-mono tracking-wider font-semibold',
                  roleColors[role].badge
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
              className="p-1.5 rounded-lg text-emerald-500/60 hover:text-rose-400 hover:bg-rose-950/30 transition-colors ml-1"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
      <SimulationBar />
    </header>
  );
}
