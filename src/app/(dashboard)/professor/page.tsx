'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Users,
  CheckSquare,
  PlusCircle,
  ArrowRight,
  BarChart3,
  Trash2,
  FolderPlus,
  WandSparkles,
  Radio,
  ScrollText,
  Swords,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useProfile } from '@/hooks/useProfile';
import { Subject } from '@/types';
import {
  fetchAllSubjects,
  createNewSubject,
  deleteSubjectById,
  fetchSubmissions,
  fetchAllUsers,
} from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';
import { PILOT_SUBJECTS } from '@/lib/constants';

export default function ProfessorDashboardPage() {
  const { profile } = useProfile();
  const professorName = profile?.display_name ? `Prof. ${profile.display_name}` : 'Faculty Professor';

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [pendingGradingCount, setPendingGradingCount] = useState(0);
  const [totalStudentsCount, setTotalStudentsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [subs, submissions, users] = await Promise.all([
        fetchAllSubjects(),
        fetchSubmissions(),
        fetchAllUsers(),
      ]);

      const coreCodes = new Set(PILOT_SUBJECTS.map((subject) => subject.code));
      setSubjects(subs.filter((subject) => coreCodes.has(subject.code.toUpperCase())));
      setPendingGradingCount(submissions.filter((s) => s.status === 'pending').length);
      setTotalStudentsCount(users.filter((u) => u.role === 'student').length);
    } catch (err) {
      console.error('Error loading professor dashboard:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useRealtimeSubscription(['SUBJECTS_UPDATED', 'SUBMISSIONS_UPDATED', 'QUESTS_UPDATED', 'ALL_DATA_CLEARED'], () => {
    loadData();
  });

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim() || !newName.trim()) return;
    setCreating(true);

    try {
      await createNewSubject({
        code: newCode,
        name: newName,
        description: newDesc,
        created_by: profile?.id,
      });

      setShowModal(false);
      setNewCode('');
      setNewName('');
      setNewDesc('');
      await loadData();
    } catch (err) {
      console.error('Error creating subject:', err);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteSubject = async (subId: string, subCode: string) => {
    if (!confirm(`Are you sure you want to delete ${subCode}? All its quests and submissions will be removed.`)) return;
    setDeletingId(subId);
    try {
      await deleteSubjectById(subId, subCode);
      await loadData();
    } finally {
      setDeletingId(null);
    }
  };

  const statCards = [
    { label: 'Registered Students', value: totalStudentsCount, icon: Users, tone: '#38bdf8', panel: '#10212b', code: 'PARTY' },
    { label: 'Active Subjects', value: subjects.length, icon: BookOpen, tone: '#34d399', panel: '#10241d', code: 'REALMS' },
    { label: 'Pending Grading', value: pendingGradingCount, icon: CheckSquare, tone: '#fbbf24', panel: '#2b1d0c', code: 'QUEUE' },
    { label: 'Live Portal Sync', value: 'ONLINE', icon: Radio, tone: '#c084fc', panel: '#24132e', code: 'SYNC' },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Professor Command HUD */}
      <section className="prof-command-hud">
        <div className="prof-command-emblem" aria-hidden="true">
          <div className="prof-command-emblem-inner">
            <ScrollText className="w-8 h-8" />
          </div>
          <span>FACULTY</span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="pixel-kicker">QUEST MASTER CONSOLE</span>
            <span className="pixel-live-chip"><span /> LIVE</span>
          </div>
          <h1 className="text-xl sm:text-2xl text-amber-100">
            Welcome, <span className="text-sky-300">{professorName}</span>
          </h1>
          <p className="text-xs text-amber-200/65 mt-2 max-w-2xl leading-relaxed">
            Choose one of the predefined CITCS core subjects, publish optional learning activities, and review student participation.
          </p>

          <div className="flex flex-wrap gap-2 mt-4">
            <span className="pixel-status-chip"><BookOpen className="w-3 h-3" /> {subjects.length} SUBJECTS</span>
            <span className="pixel-status-chip"><Users className="w-3 h-3" /> {totalStudentsCount} STUDENTS</span>
            <span className="pixel-status-chip"><Swords className="w-3 h-3" /> {pendingGradingCount} TO GRADE</span>
          </div>
        </div>

        <div className="shrink-0 flex flex-col items-stretch gap-2 w-full sm:w-auto">
          <div className="prof-command-rune">
            <WandSparkles className="w-5 h-5" />
            <div>
              <span>COURSE FORGE</span>
              <strong>READY</strong>
            </div>
          </div>
          <div className="text-xs text-emerald-200/70 border border-emerald-700/50 px-3 py-2 rounded-lg">Core subject catalog is predefined</div>
        </div>
      </section>

      {/* Metrics */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="pixel-stat-tile" style={{ '--stat-tone': stat.tone, '--stat-panel': stat.panel } as React.CSSProperties}>
              <div className="pixel-stat-icon"><Icon className="w-5 h-5" /></div>
              <div className="min-w-0">
                <span className="pixel-stat-code">{stat.code}</span>
                <p className="text-[11px] text-amber-200/65 mt-1 truncate">{stat.label}</p>
                <strong className="block text-lg sm:text-xl text-amber-50 mt-1">{stat.value}</strong>
              </div>
            </div>
          );
        })}
      </div>

      {/* Subject Forge */}
      <section className="flex flex-col gap-4">
        <div className="pixel-section-bar">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
            <h2 className="truncate">SUBJECT FORGE</h2>
            <span className="pixel-count-chip">{subjects.length} ACTIVE</span>
          </div>
          <span className="text-[10px] text-emerald-200/60">SELECT A SUBJECT TO CREATE AN OPTIONAL ACTIVITY</span>
        </div>

        {loading ? (
          <div className="pixel-empty-panel py-14 text-center text-xs text-amber-300">Loading faculty realm data...</div>
        ) : subjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {subjects.map((sub, index) => (
              <div key={sub.id} className="prof-subject-card">
                <div className="prof-subject-card-top">
                  <span className="prof-subject-slot">SLOT {String(index + 1).padStart(2, '0')}</span>
                  <Badge variant="emerald">Active</Badge>
                </div>

                <div className="flex gap-3 items-start">
                  <div className="prof-subject-code">{sub.code}</div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-amber-50">{sub.name}</h3>
                    <p className="text-xs text-amber-200/60 mt-2 line-clamp-2 leading-relaxed">
                      {sub.description || 'No course description provided.'}
                    </p>
                  </div>
                </div>

                <div className="prof-subject-actions">
                  <Link href={`/professor/subjects/${sub.code.toLowerCase()}/quests/new`}>
                    <Button size="sm" variant="secondary">+ Quest</Button>
                  </Link>
                  <div className="flex items-center gap-2 ml-auto">

                    <Link href={`/professor/subjects/${sub.code.toLowerCase()}`}>
                      <Button size="sm" variant="primary">Open Hub <ArrowRight className="w-3 h-3" /></Button>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="pixel-empty-panel py-14 px-6 text-center flex flex-col items-center gap-4">
            <div className="pixel-empty-icon"><FolderPlus className="w-8 h-8" /></div>
            <div>
              <h3 className="text-amber-100">QUEST FORGE EMPTY</h3>
              <p className="text-xs text-amber-200/60 max-w-xl mt-2 leading-relaxed">
                Create your first CITCS subject. It will immediately become available to the connected Student and Admin portals.
              </p>
            </div>
            <p className="text-xs text-emerald-300/70 max-w-xl">The three core subjects are maintained by SmartLearn. Once the database catalog migration is applied, choose a subject above to publish an optional activity.</p>
          </div>
        )}
      </section>

      {/* Create Subject Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4" onMouseDown={(e) => {
          if (e.target === e.currentTarget) setShowModal(false);
        }}>
          <div className="pixel-modal-frame w-full max-w-2xl">
            <div className="pixel-modal-titlebar">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-amber-300" />
                <h2>CREATE NEW SUBJECT</h2>
              </div>
              <button onClick={() => setShowModal(false)} className="pixel-modal-close" aria-label="Close">×</button>
            </div>

            <form onSubmit={handleCreateSubject} className="p-5 sm:p-6 flex flex-col gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex flex-col gap-2 sm:col-span-1">
                  <label className="text-[9px] text-amber-200">Subject Code</label>
                  <input
                    type="text"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    placeholder="e.g. CP1"
                    required
                    className="w-full px-3 py-3 text-sm font-mono font-bold uppercase"
                  />
                </div>

                <div className="flex flex-col gap-2 sm:col-span-2">
                  <label className="text-[9px] text-amber-200">Subject Name</label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Computer Programming 1"
                    required
                    className="w-full px-3 py-3 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[9px] text-amber-200">Description</label>
                <textarea
                  rows={4}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Outline topics, objectives, and course goals..."
                  className="w-full p-3 text-xs leading-relaxed"
                />
              </div>

              <div className="pixel-modal-footer">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowModal(false)}>Cancel</Button>
                <Button type="submit" variant="fairy" isLoading={creating}>Save & Broadcast Live</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
