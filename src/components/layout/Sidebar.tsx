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
  CheckSquare,
  BarChart3,
  AlertTriangle,
  PlusCircle,
} from 'lucide-react';
import { UserRole, Subject } from '@/types';
import { cn } from '@/lib/utils';
import { fetchAllSubjects } from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';

export interface SidebarProps {
  role: UserRole;
  subjectId?: string;
}

export function Sidebar({ role }: SidebarProps) {
  const pathname = usePathname();
  const [subjects, setSubjects] = useState<Subject[]>([]);

  const loadSubjects = useCallback(async () => {
    try {
      const list = await fetchAllSubjects();
      setSubjects(list);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  useRealtimeSubscription(['SUBJECTS_UPDATED', 'ALL_DATA_CLEARED'], () => {
    loadSubjects();
  });

  const studentNav = [
    { name: 'Dashboard', href: '/student', icon: LayoutDashboard },
    { name: 'Progress Maps', href: '/student', icon: Compass },
    { name: 'Achievements', href: '/student/achievements', icon: Award },
    { name: 'Leaderboard', href: '/student/leaderboard', icon: Trophy },
    { name: 'Guilds', href: '/student/guilds', icon: Users },
  ];

  const professorNav = [
    { name: 'Overview', href: '/professor', icon: LayoutDashboard },
    { name: 'All Subjects', href: '/professor/subjects', icon: BookOpen },
  ];

  const adminNav = [
    { name: 'Overview', href: '/admin', icon: LayoutDashboard },
    { name: 'Engagement Heatmap', href: '/admin/analytics', icon: BarChart3 },
    { name: 'At-Risk System', href: '/admin/at-risk', icon: AlertTriangle },
    { name: 'User Management', href: '/admin/users', icon: Users },
  ];

  const currentNav = role === 'admin' ? adminNav : role === 'professor' ? professorNav : studentNav;

  return (
    <aside className="w-64 shrink-0 hidden lg:flex flex-col gap-6 p-5 border-r border-emerald-950/80 bg-[#06120d]/80 min-h-[calc(100vh-4rem)]">
      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-500/70 px-3 py-1">
          Navigation
        </span>
        <nav className="flex flex-col gap-1.5">
          {currentNav.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || (item.href !== `/${role}` && pathname.startsWith(item.href));
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group',
                  isActive
                    ? 'bg-gradient-to-r from-emerald-900/70 to-emerald-950/90 text-emerald-100 border border-emerald-500/50 shadow-sm shadow-emerald-950 scale-[1.02]'
                    : 'text-emerald-300/70 hover:text-emerald-100 hover:bg-emerald-950/40 hover:border-emerald-900/40 border border-transparent hover:translate-x-1'
                )}
              >
                <Icon
                  className={cn(
                    'w-4 h-4 transition-colors',
                    isActive ? 'text-lime-300' : 'text-emerald-500/70 group-hover:text-emerald-300'
                  )}
                />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Dynamic Subjects Section */}
      <div className="mt-auto p-4 rounded-2xl bg-gradient-to-b from-[#0e241b] to-[#081812] border border-emerald-900/50 flex flex-col gap-2 shadow-inner">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-bold text-emerald-100">Subjects</span>
          </div>
          <span className="text-[10px] font-mono text-emerald-400/70">{subjects.length} Active</span>
        </div>

        <div className="flex flex-col gap-1 text-xs">
          {subjects.length > 0 ? (
            subjects.map((s) => (
              <Link
                key={s.id}
                href={
                  role === 'student'
                    ? `/student/subjects/${s.code.toLowerCase()}`
                    : `/professor/subjects/${s.code.toLowerCase()}`
                }
                className="px-2.5 py-1.5 rounded-lg text-emerald-300/80 hover:bg-emerald-900/40 hover:text-emerald-100 transition-colors flex items-center justify-between"
              >
                <span className="truncate max-w-[120px]">{s.name}</span>
                <span className="text-[10px] font-mono font-bold text-emerald-400">{s.code}</span>
              </Link>
            ))
          ) : (
            <div className="py-2 text-center text-[11px] text-emerald-500/60">
              {role === 'professor' ? (
                <Link href="/professor/subjects" className="text-lime-300 hover:underline">
                  + Create First Subject
                </Link>
              ) : (
                'No subjects created yet'
              )}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
