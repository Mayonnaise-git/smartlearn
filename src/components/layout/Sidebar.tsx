'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Compass,
  Award,
  Trophy,
  Users,
  BookOpen,
  BarChart3,
  Shield,
  AlertTriangle,
  Gamepad2,
  Map,
  Menu,
} from 'lucide-react';
import { UserRole, Subject } from '@/types';
import { cn } from '@/lib/utils';
import { fetchAllSubjects } from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';
import { PILOT_SUBJECTS } from '@/lib/constants';

export interface SidebarProps {
  role: UserRole;
  subjectId?: string;
}

export function Sidebar({ role }: SidebarProps) {
  const pathname = usePathname();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);

  const loadSubjects = useCallback(async () => {
    try {
      const list = await fetchAllSubjects();
      if (role === 'student') {
        const coreCodes = new Set(PILOT_SUBJECTS.map((subject) => subject.code));
        setSubjects(list.filter((subject) => coreCodes.has(subject.code.toUpperCase())));
      } else {
        setSubjects(list);
      }
    } catch {
      // ignore
    }
  }, [role]);

  useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  // Close the mobile drawer after navigation or when Escape is pressed.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  useRealtimeSubscription(['SUBJECTS_UPDATED', 'ENROLLMENTS_UPDATED', 'ALL_DATA_CLEARED'], () => {
    loadSubjects();
  });

  const studentNav = [
    { name: 'Dashboard',  href: '/student',               icon: LayoutDashboard, tag: 'HUB' },
    { name: 'Quests',     href: '/student/quests',               icon: Compass,         tag: 'MAP' },
    { name: 'Adventure Mode', href: '/student/realm', icon: Gamepad2, tag: 'PLAY' },
    { name: 'Progress Map', href: '/student/progress-map', icon: Map, tag: 'PATH' },
    { name: 'Achievements',href: '/student/achievements', icon: Award,           tag: 'XP'  },
    { name: 'Leaderboard',href: '/student/leaderboard',  icon: Trophy,          tag: 'TOP' },
    { name: 'Guilds',     href: '/student/guilds',        icon: Users,           tag: 'CO-OP'},
  ];

  const professorNav = [
    { name: 'Overview',      href: '/professor',            icon: LayoutDashboard, tag: 'HQ'  },
    { name: 'All Subjects',  href: '/professor/subjects',   icon: BookOpen,        tag: 'LIB' },
    { name: 'AI Monitoring', href: '/professor/monitoring', icon: BarChart3,       tag: 'MON' },
    { name: 'Syllabus & AI', href: '/professor/syllabus',   icon: Compass,         tag: 'AI'  },
  ];

  const adminNav = [
    { name: 'Overview',         href: '/admin',            icon: LayoutDashboard, tag: 'HQ'   },
    { name: 'AI Monitoring',    href: '/admin/monitoring', icon: Shield,          tag: 'MON'  },
    { name: 'Heatmap',          href: '/admin/analytics',  icon: BarChart3,       tag: 'DATA' },
    { name: 'Learning Support', href: '/admin/at-risk',    icon: BookOpen,        tag: 'INSIGHT' },
    { name: 'Syllabus & AI',    href: '/admin/syllabus',   icon: Compass,         tag: 'AI'   },
    { name: 'User Management',  href: '/admin/users',      icon: Users,           tag: 'USR'  },
  ];

  const currentNav = role === 'admin' ? adminNav : role === 'professor' ? professorNav : studentNav;

  return (
    <>
      {/* Mobile/tablet navigation trigger. Desktop sidebar remains unchanged. */}
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label="Open navigation menu"
        aria-expanded={mobileOpen}
        aria-controls="smartlearn-sidebar"
        className="fixed left-3 top-[4.5rem] z-40 flex h-10 w-10 items-center justify-center border border-amber-500/60 bg-[#2a1a0f] text-amber-300 shadow-lg lg:hidden"
        style={{ boxShadow: 'inset 0 0 0 1px rgba(251,191,36,0.18), 0 4px 12px rgba(0,0,0,0.45)' }}
      >
        <Menu className="h-5 w-5" />
      </button>

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/65 lg:hidden"
        />
      )}

      <aside
      id="smartlearn-sidebar"
      className={cn(
        'w-64 shrink-0 flex flex-col gap-6 p-4 min-h-[calc(100vh-4rem)]',
        'fixed left-0 top-16 bottom-0 z-50 h-[calc(100dvh-4rem)] overflow-y-auto transition-transform duration-200 lg:sticky lg:top-16 lg:z-auto lg:h-auto lg:translate-x-0 lg:overflow-visible',
        mobileOpen ? 'translate-x-0' : '-translate-x-full',
        'lg:translate-x-0'
      )}
      style={{
        background: 'linear-gradient(180deg, #2a1a0f 0%, #170d07 100%)',
        borderRight: '2px solid #8c5b32',
        boxShadow: '2px 0 16px rgba(0,0,0,0.7)',
      }}
    >
      {/* Section Label */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2 px-2 py-2 mb-1">
          {/* Pixel decorative corners */}
          <div className="w-2 h-2 bg-amber-400" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%)' }} />
          <span
            className="text-[8px] text-amber-500/70 uppercase tracking-widest flex-1"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            Navigation
          </span>
          <div className="w-2 h-2 bg-amber-700" />
        </div>

        <nav className="flex flex-col gap-1">
          {currentNav.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || (item.href !== `/${role}` && pathname.startsWith(item.href));
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'pixel-nav-item flex items-center gap-3 px-4 py-3 text-sm font-medium transition-all duration-100 group relative',
                  isActive ? 'active' : 'text-amber-400/60 hover:text-amber-100 hover:bg-[#382010]',
                )}
                style={isActive ? {
                  boxShadow: 'inset 0 0 0 1px #fbbf24',
                  background: '#5e3b1f',
                  color: '#fde047',
                } : {}}
              >
                {/* Active left bar */}
                {isActive && (
                  <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-yellow-300" />
                )}

                <Icon
                  className={cn(
                    'w-4 h-4 transition-colors shrink-0',
                    isActive ? 'text-yellow-300' : 'text-amber-600 group-hover:text-amber-300',
                  )}
                />
                <span className="flex-1 text-xs">{item.name}</span>

                {/* Pixel tag badge */}
                <span
                  className={cn(
                    'text-[6px] px-1 py-0.5 tracking-widest',
                    isActive
                      ? 'text-yellow-300 bg-yellow-900/30'
                      : 'text-amber-600/60 bg-amber-950/60 group-hover:text-amber-400/80',
                  )}
                  style={{
                    fontFamily: "'Press Start 2P', monospace",
                    boxShadow: isActive
                      ? 'inset 0 0 0 1px rgba(253,224,71,0.4)'
                      : 'inset 0 0 0 1px rgba(217,119,6,0.15)',
                  }}
                >
                  {item.tag}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Subjects Panel */}
      <div className="mt-auto flex flex-col gap-2">
        {/* Pixel header */}
        <div
          className="flex items-center justify-between px-3 py-2"
          style={{
            background: 'linear-gradient(90deg, #3d2415 0%, #2a1a0f 100%)',
            boxShadow: 'inset 0 0 0 1px #59391f, inset 2px 2px 0 0 rgba(140,91,50,0.2), inset -2px -2px 0 0 rgba(0,0,0,0.4)',
            border: '1px solid #8c5b32',
          }}
        >
          <div className="flex items-center gap-2">
            <BookOpen className="w-3.5 h-3.5 text-amber-400" />
            <span
              className="text-[8px] text-amber-100"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              Subjects
            </span>
          </div>
          <span
            className="text-[7px] text-yellow-400 px-1 py-0.5"
            style={{
              fontFamily: "'Press Start 2P', monospace",
              boxShadow: 'inset 0 0 0 1px rgba(251,191,36,0.3)',
            }}
          >
            {subjects.length} ACT
          </span>
        </div>

        <div
          className="flex flex-col gap-0.5 px-1 pb-2"
          style={{
            background: 'rgba(20,12,6,0.8)',
            boxShadow: 'inset 0 0 0 1px rgba(89,57,31,0.3)',
          }}
        >
          {subjects.length > 0 ? (
            subjects.map((s) => (
              <Link
                key={s.id}
                href={
                  role === 'student'
                    ? `/student/subjects/${s.code.toLowerCase()}`
                    : `/professor/subjects/${s.code.toLowerCase()}`
                }
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between px-3 py-2 text-xs text-amber-300/70 hover:text-amber-100 hover:bg-[#382010] transition-colors group"
                style={{
                  borderLeft: '2px solid transparent',
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLAnchorElement).style.borderLeftColor = 'rgba(251,191,36,0.5)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLAnchorElement).style.borderLeftColor = 'transparent';
                }}
              >
                <span className="truncate max-w-[110px]">{s.name}</span>
                <span
                  className="text-[7px] font-bold text-yellow-400 px-1 shrink-0"
                  style={{
                    fontFamily: "'Press Start 2P', monospace",
                    boxShadow: 'inset 0 0 0 1px rgba(251,191,36,0.25)',
                  }}
                >
                  {s.code}
                </span>
              </Link>
            ))
          ) : (
            <div className="py-3 text-center">
              {role === 'professor' ? (
                <Link
                  href="/professor/subjects"
                  className="text-[8px] text-yellow-300 hover:text-yellow-200"
                  style={{ fontFamily: "'Press Start 2P', monospace" }}
                >
                  + Create Subject
                </Link>
              ) : (
                <span
                  className="text-[8px] text-amber-600"
                  style={{ fontFamily: "'Press Start 2P', monospace" }}
                >
                  No subjects yet
                </span>
              )}
            </div>
          )}
        </div>

        {/* Pixel bottom decoration */}
        <div className="flex items-center gap-1 px-2">
          <div className="flex-1 h-px bg-amber-900/60" />
          <div className="flex gap-0.5">
            {[...Array(4)].map((_, i) => (
              <div key={i} className={`w-1 h-1 ${i % 2 === 0 ? 'bg-amber-700/60' : 'bg-amber-900/40'}`} />
            ))}
          </div>
          <div className="flex-1 h-px bg-amber-900/60" />
        </div>
      </div>
      </aside>
    </>
  );
}
