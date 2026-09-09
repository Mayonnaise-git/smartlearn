'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { BookOpen, Users, CheckSquare, PlusCircle, ArrowRight, BarChart3, Trash2, FolderPlus, Sparkles } from 'lucide-react';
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

      setSubjects(subs);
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

  // Real-time listener: instantly reload when subjects, quests, submissions, or data wipe occurs!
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
        professor_id: profile?.id,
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

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-[#0d2a1f] to-[#081a13] border border-sky-500/30">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Welcome, <span className="text-sky-400">{professorName}</span>
          </h1>
          <p className="text-xs sm:text-sm text-emerald-400/80 mt-1">
            Author gamified quests, configure Progress Maps, and grade student submissions.
          </p>
        </div>

        <Button size="md" variant="fairy" onClick={() => setShowModal(true)}>
          <PlusCircle className="w-5 h-5" /> Create Subject
        </Button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card className="p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-sky-950/80 border border-sky-500/40 flex items-center justify-center text-sky-400">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-emerald-400/70 font-medium">Registered Students</span>
            <div className="text-2xl font-bold text-white mt-0.5">{totalStudentsCount}</div>
          </div>
        </Card>

        <Card className="p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-950/80 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-emerald-400/70 font-medium">Active Subjects</span>
            <div className="text-2xl font-bold text-white mt-0.5">{subjects.length}</div>
          </div>
        </Card>

        <Card className="p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-950/80 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <CheckSquare className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-amber-400/80 font-medium">Pending Grading</span>
            <div className="text-2xl font-bold text-amber-300 mt-0.5 flex items-center gap-2">
              {pendingGradingCount}
              {pendingGradingCount > 0 && (
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
              )}
            </div>
          </div>
        </Card>

        <Card className="p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-950/80 border border-purple-500/40 flex items-center justify-center text-purple-400">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-emerald-400/70 font-medium">Live Multi-Portal Sync</span>
            <div className="text-xs font-bold text-emerald-300 mt-1 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> Active
            </div>
          </div>
        </Card>
      </div>

      {/* Grid: Managed Subjects */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-emerald-100 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-400" />
            Your Created Subjects ({subjects.length})
          </h2>
          <Button size="sm" variant="ghost" onClick={() => setShowModal(true)}>
            + Add New Subject
          </Button>
        </div>

        {loading ? (
          <div className="p-12 text-center text-xs text-emerald-400">Loading subjects...</div>
        ) : subjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {subjects.map((sub) => (
              <Card key={sub.id} hoverEffect className="p-6 flex flex-col justify-between gap-5">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-emerald-950/80 text-lime-300 border border-emerald-500/30">
                      {sub.code}
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge variant="emerald">Active</Badge>
                      <button
                        onClick={() => handleDeleteSubject(sub.id, sub.code)}
                        disabled={deletingId === sub.id}
                        className="p-1 rounded-lg text-rose-400/60 hover:text-rose-300 hover:bg-rose-950/50 transition-colors"
                        title="Delete Subject"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <h3 className="text-lg font-bold text-white">{sub.name}</h3>
                  <p className="text-xs text-emerald-300/80 mt-2 line-clamp-2 leading-relaxed">
                    {sub.description || 'No course description provided.'}
                  </p>
                </div>

                <div className="pt-4 border-t border-emerald-900/60 flex items-center justify-between gap-2">
                  <Link href={`/professor/subjects/${sub.code.toLowerCase()}/quests/new`}>
                    <Button size="sm" variant="secondary" className="text-xs">
                      + Quest
                    </Button>
                  </Link>
                  <Link href={`/professor/subjects/${sub.code.toLowerCase()}`}>
                    <Button size="sm" variant="primary" className="text-xs">
                      Open Hub <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="p-12 rounded-2xl bg-[#091f16] border border-dashed border-emerald-800/60 text-center flex flex-col items-center gap-3">
            <FolderPlus className="w-12 h-12 text-emerald-400/60" />
            <h3 className="text-base font-bold text-white">No Subjects Created Yet</h3>
            <p className="text-xs text-emerald-400/70 max-w-md">
              Create your own CITCS subject to author learning quests, manage student enrollments, and launch Progress Maps. Changes will instantly appear in the Student and Admin portals!
            </p>
            <Button size="md" variant="fairy" onClick={() => setShowModal(true)} className="mt-2">
              <PlusCircle className="w-4 h-4" /> Create Your First Subject
            </Button>
          </div>
        )}
      </div>

      {/* Create Subject Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg p-6 sm:p-8 rounded-2xl bg-[#091f16] border border-emerald-500/40 shadow-card-glow flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-emerald-900/60 pb-3">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-emerald-400" />
                Create New Subject
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-emerald-400/70 hover:text-white text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSubject} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1.5 sm:col-span-1">
                  <label className="text-xs font-semibold text-emerald-200">Subject Code</label>
                  <input
                    type="text"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    placeholder="e.g. CP1"
                    required
                    className="w-full px-3 py-2 bg-[#051811] border border-emerald-900/80 rounded-xl text-sm font-mono font-bold text-emerald-100 placeholder:text-emerald-700 uppercase focus:outline-none focus:border-emerald-400"
                  />
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="text-xs font-semibold text-emerald-200">Subject Name</label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Computer Programming 1"
                    required
                    className="w-full px-3 py-2 bg-[#051811] border border-emerald-900/80 rounded-xl text-sm text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-emerald-200">Description</label>
                <textarea
                  rows={4}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Outline topics, objectives, and course goals..."
                  className="w-full p-3 bg-[#051811] border border-emerald-900/80 rounded-xl text-xs text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div className="pt-3 border-t border-emerald-900/60 flex items-center justify-end gap-3">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="fairy" isLoading={creating}>
                  Save & Broadcast Live
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
