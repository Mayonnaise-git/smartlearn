'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Trash2, Radio, CheckCircle, Lock, RefreshCw } from 'lucide-react';
import { clearAllDatabaseData } from '@/lib/data-service';
import { useProfile } from '@/hooks/useProfile';

export function SimulationBar() {
  const pathname = usePathname();
  const { profile } = useProfile();
  const [clearing, setClearing] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [clearedNotice, setClearedNotice] = useState(false);

  const isStudent = pathname?.startsWith('/student');
  const isProf = pathname?.startsWith('/professor');
  const isAdmin = pathname?.startsWith('/admin');

  const userRole = profile?.role;

  const handleWipeData = async () => {
    setClearing(true);
    await clearAllDatabaseData();
    setClearing(false);
    setShowConfirm(false);
    setClearedNotice(true);
    setTimeout(() => setClearedNotice(false), 3500);
  };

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
          Role: <strong className="text-emerald-200 capitalize">{userRole || 'Authenticated'}</strong> (Restricted to respective portal)
        </span>
      </div>

      {/* Portal Switcher & Clean Slate Action */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-emerald-500/80 font-medium hidden md:inline">Portal:</span>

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
            className={`px-2.5 py-1 rounded-lg font-bold transition-all text-xs flex items-center gap-1 ${
              isStudent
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
            className={`px-2.5 py-1 rounded-lg font-bold transition-all text-xs flex items-center gap-1 ${
              isProf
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
            className={`px-2.5 py-1 rounded-lg font-bold transition-all text-xs flex items-center gap-1 ${
              isAdmin
                ? 'bg-purple-600 text-white shadow-sm ring-1 ring-purple-400'
                : 'text-purple-400 hover:text-white hover:bg-purple-950/60'
            }`}
          >
            🛡️ Admin / Dean
          </Link>
        )}

        {/* Wipe Data Action */}
        <button
          onClick={() => setShowConfirm(true)}
          className="ml-2 px-2.5 py-1 rounded-lg bg-rose-950/60 border border-rose-800/60 text-rose-300 hover:text-white hover:bg-rose-900/80 transition-all font-semibold flex items-center gap-1.5"
          title="Erase all data to simulate from scratch"
        >
          <Trash2 className="w-3.5 h-3.5 text-rose-400" />
          <span>Wipe All Data</span>
        </button>
      </div>

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md p-6 rounded-2xl bg-[#091f16] border border-rose-500/40 shadow-card-glow flex flex-col gap-4">
            <div className="flex items-center gap-3 text-rose-300">
              <div className="w-10 h-10 rounded-xl bg-rose-950 border border-rose-500/40 flex items-center justify-center">
                <Trash2 className="w-5 h-5 text-rose-400" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Wipe All Existing Data?</h3>
                <p className="text-xs text-rose-300/80">Reset LMS to a 100% clean simulation state</p>
              </div>
            </div>

            <p className="text-xs text-emerald-200/90 leading-relaxed bg-[#05140e] p-3 rounded-xl border border-emerald-950">
              This will permanently delete all created subjects, quests, student submissions, notifications, and XP records from both the database and active portals so you can test adding and modifying data live.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowConfirm(false)}
                className="px-3.5 py-1.5 rounded-xl text-xs text-emerald-300 hover:text-white hover:bg-emerald-950/60"
              >
                Cancel
              </button>
              <button
                onClick={handleWipeData}
                disabled={clearing}
                className="px-4 py-1.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow-sm flex items-center gap-2"
              >
                {clearing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                {clearing ? 'Clearing...' : 'Yes, Wipe Everything Clean'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cleared Notification Toast */}
      {clearedNotice && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-xl bg-emerald-900/95 border border-emerald-400 text-white text-xs shadow-fairy-glow flex items-center gap-3 animate-fade-in">
          <CheckCircle className="w-5 h-5 text-lime-300 shrink-0" />
          <div>
            <div className="font-bold">All Portal Data Wiped!</div>
            <div className="text-emerald-200 text-[11px]">Portals are now in a fresh, clean simulation state.</div>
          </div>
        </div>
      )}
    </div>
  );
}
