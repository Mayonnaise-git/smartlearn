'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { BookOpen, PlusCircle, Users, CheckSquare, ArrowRight, FolderPlus, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useProfile } from '@/hooks/useProfile';
import { Subject } from '@/types';
import { fetchAllSubjects, createNewSubject, deleteSubjectById } from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';

export default function ProfessorSubjectsPage() {
  const { profile } = useProfile();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadSubjects = useCallback(async () => {
    try {
      const data = await fetchAllSubjects();
      setSubjects(data);
    } catch (err) {
      console.error('Error fetching subjects:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  // Realtime subscription
  useRealtimeSubscription(['SUBJECTS_UPDATED', 'ALL_DATA_CLEARED'], () => {
    loadSubjects();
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
      await loadSubjects();
    } catch (err) {
      console.error('Error creating subject:', err);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteSubject = async (subId: string, subCode: string) => {
    if (!confirm(`Delete ${subCode}? This will immediately remove it from all student progress maps.`)) return;
    setDeletingId(subId);
    try {
      await deleteSubjectById(subId, subCode);
      await loadSubjects();
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-[#0d2a1f] to-[#081a13] border border-emerald-500/30">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
            <BookOpen className="w-7 h-7 text-emerald-400" />
            Subject Management
          </h1>
          <p className="text-xs sm:text-sm text-emerald-400/80 mt-1">
            Author courses, organize quest skill trees, and manage student rosters in real-time.
          </p>
        </div>

        <Button size="md" variant="fairy" onClick={() => setShowModal(true)}>
          <PlusCircle className="w-5 h-5" /> Create Subject
        </Button>
      </div>

      {/* Subjects List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full p-12 text-center text-xs text-emerald-400">Loading subjects...</div>
        ) : subjects.length > 0 ? (
          subjects.map((sub) => (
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
                <h3 className="text-lg font-bold text-white leading-snug">{sub.name}</h3>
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
          ))
        ) : (
          <div className="col-span-full p-12 rounded-2xl bg-gradient-to-b from-[#0e241b] to-[#081812] border border-dashed border-emerald-800/60 text-center flex flex-col items-center gap-3">
            <FolderPlus className="w-12 h-12 text-emerald-400/60" />
            <h3 className="text-base font-bold text-white">No Subjects Created Yet</h3>
            <p className="text-xs text-emerald-400/70 max-w-md">
              Create your first CITCS subject to author learning quests and enroll students into the gamified Progress Map.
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
