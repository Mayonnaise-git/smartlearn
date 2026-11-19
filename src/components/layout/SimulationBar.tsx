
'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Trash2, Radio, Lock } from 'lucide-react';
import { useProfile } from '@/hooks/useProfile';

export function SimulationBar() {
  const pathname = usePathname();
  const { profile } = useProfile();

  const isStudent = pathname?.startsWith('/student');
  const isProf = pathname?.startsWith('/professor');
  const isAdmin = pathname?.startsWith('/admin');

  const userRole = profile?.role;

  return (
    <div className="w-full bg-[#05140e] border-b border-emerald-900/60 py-2 px-4 sm:px-8 text-xs flex flex-wrap items-center justify-between gap-3 shadow-inner">

      {/* Live Sync Indicator */}
      <div className="flex items-center gap-2.5">
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-lime-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-lime-500" />
        </span>

        <span className="text-emerald-300 font-semibold flex items-center gap-1.5">
          <Radio className="w-3.5 h-3.5 text-lime-400" />
          Real-time Sync Active
        </span>

        <span className="hidden sm:inline text-emerald-600">|</span>

        <span className="hidden sm:inline text-emerald-400/70">
          Role: <strong className="text-emerald-200 capitalize">
            {userRole || 'Authenticated'}
          </strong> (Restricted to respective portal)
        </span>
      </div>

      {/* Portal Switcher */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-emerald-500/80 font-medium hidden md:inline">
          Portal:
        </span>

        {/* Student Portal */}
        {userRole && userRole !== 'student' ? (
          <span
            className="px-2.5 py-1 rounded-lg text-emerald-700/50 text-xs flex items-center gap-1 cursor-not-allowed bg-[#071911]"
            title="Access restricted to Student accounts"
          >
            <Lock className="w-3 h-3" /> Student
          </span>
        ) : (
          <Link
            href="/student"
            className={`px-2.5 py-1 rounded-lg font-bold transition-all text-xs flex items-center gap-1 ${isStudent
              ? 'bg-emerald-600 text-white shadow-sm ring-1 ring-emerald-400'
              : 'text-emerald-400 hover:text-white hover:bg-emerald-950/60'
              }`}
          >
            🎓 Student
          </Link>
        )}

        {/* Professor Portal */}
        {userRole && userRole !== 'professor' ? (
          <span
            className="px-2.5 py-1 rounded-lg text-sky-900/50 text-xs flex items-center gap-1 cursor-not-allowed bg-[#071911]"
            title="Access restricted to Professor accounts"
          >
            <Lock className="w-3 h-3" /> Professor
          </span>
        ) : (
          <Link
            href="/professor"
            className={`px-2.5 py-1 rounded-lg font-bold transition-all text-xs flex items-center gap-1 ${isProf
              ? 'bg-sky-600 text-white shadow-sm ring-1 ring-sky-400'
              : 'text-sky-400 hover:text-white hover:bg-sky-950/60'
              }`}
          >
            👨‍🏫 Professor
          </Link>
        )}

        {/* Admin Portal */}
        {userRole && userRole !== 'admin' ? (
          <span
            className="px-2.5 py-1 rounded-lg text-purple-900/50 text-xs flex items-center gap-1 cursor-not-allowed bg-[#071911]"
            title="Access restricted to Administrator accounts"
          >
            <Lock className="w-3 h-3" /> Admin / Dean
          </span>
        ) : (
          <Link
            href="/admin"
            className={`px-2.5 py-1 rounded-lg font-bold transition-all text-xs flex items-center gap-1 ${isAdmin
              ? 'bg-purple-600 text-white shadow-sm ring-1 ring-purple-400'
              : 'text-purple-400 hover:text-white hover:bg-purple-950/60'
              }`}
          >
            🛡️ Admin / Dean
          </Link>
        )}

        {/* Wipe Data - Temporarily Disabled */}
        <button
          type="button"
          disabled
          className="ml-2 px-2.5 py-1 rounded-lg bg-gray-900/60 border border-gray-700/60 text-gray-500 cursor-not-allowed opacity-60 font-semibold flex items-center gap-1.5"
          title="Temporarily disabled to protect SmartLearn database records"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Wipe Disabled</span>
        </button>
      </div>
    </div>
  );
}
