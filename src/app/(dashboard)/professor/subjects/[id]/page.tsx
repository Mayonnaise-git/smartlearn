'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { PlusCircle, Users, CheckSquare, ArrowLeft, Sparkles, FileCode, Trash2, Pencil } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Quest, Subject } from '@/types';
import { fetchQuestsForSubject, fetchAllSubjects, deleteQuestById } from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';

export default function ProfessorSubjectDetailPage() {
  const params = useParams();
  const subjectCode = (params?.id as string)?.toUpperCase() || 'CP1';

  const [subject, setSubject] = useState<Subject | null>(null);
  const [quests, setQuests] = useState<Quest[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [allSubs, subjectQuests] = await Promise.all([
        fetchAllSubjects(),
        fetchQuestsForSubject(subjectCode),
      ]);

      const matchedSub = allSubs.find((s) => s.code.toUpperCase() === subjectCode.toUpperCase());
      setSubject(matchedSub || {
        id: subjectCode.toLowerCase(),
        code: subjectCode,
        name: `${subjectCode} Course`,
        description: 'Subject workspace',
        created_by: null,
        created_at: new Date().toISOString(),
      });
      setQuests(subjectQuests);
    } catch (err) {
      console.error('Error loading quests:', err);
    } finally {
      setLoading(false);
    }
  }, [subjectCode]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time listener: refresh whenever quests or data wipe happens
  useRealtimeSubscription(['QUESTS_UPDATED', 'SUBJECTS_UPDATED', 'ALL_DATA_CLEARED'], () => {
    loadData();
  });

  const handleDeleteQuest = async (questId: string, title: string) => {
    if (!confirm(`Delete quest "${title}"?`)) return;
    setDeletingId(questId);
    try {
      await deleteQuestById(questId);
      await loadData();
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Back Link */}
      <div>
        <Link
          href="/professor/subjects"
          className="inline-flex items-center gap-1.5 text-xs text-emerald-400 hover:text-lime-300 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to All Subjects
        </Link>
      </div>

      {/* Subject Header Card */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 sm:p-8 pixel-page-banner bg-gradient-to-r from-[#0d2a1f] to-[#081a13] border border-emerald-500/30">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-950/90 border border-emerald-400/40 flex items-center justify-center font-mono font-extrabold text-xl text-lime-300 shadow-fairy-glow">
            {subjectCode}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-white">{subject?.name || `${subjectCode} Command Center`}</h1>
              <Badge variant="emerald">Active</Badge>
            </div>
            <p className="text-xs text-emerald-300/80 mt-1 max-w-xl">
              {subject?.description || 'Author and organize quest progression trees, evaluate submissions, and enroll students.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link href={`/professor/subjects/${subjectCode.toLowerCase()}/quests/new`}>
            <Button size="sm" variant="fairy">
              <PlusCircle className="w-4 h-4" /> Create Quest
            </Button>
          </Link>
          <Link href={`/professor/subjects/${subjectCode.toLowerCase()}/grading`}>
            <Button size="sm" variant="secondary">
              <CheckSquare className="w-4 h-4" /> Grading Hub
            </Button>
          </Link>
          <Link href={`/professor/subjects/${subjectCode.toLowerCase()}/enroll`}>
            <Button size="sm" variant="outline">
              <Users className="w-4 h-4" /> Enrollment
            </Button>
          </Link>
        </div>
      </div>

      {/* Quests Section */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-emerald-100 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-400" />
            Subject Quest Tree ({quests.length})
          </h2>
          <Link href={`/professor/subjects/${subjectCode.toLowerCase()}/quests/new`}>
            <span className="text-xs font-semibold text-emerald-400 hover:text-lime-300">
              + Author New Quest
            </span>
          </Link>
        </div>

        {loading ? (
          <div className="p-12 text-center text-xs text-emerald-400">Loading quests...</div>
        ) : quests.length > 0 ? (
          <div className="flex flex-col gap-3">
            {quests.map((q, i) => (
              <Card key={q.id || i} hoverEffect className="p-4 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-950/80 border border-emerald-500/30 flex items-center justify-center font-mono font-bold text-xs text-lime-300">
                    #{i + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-white">{q.title}</h3>
                      <Badge variant="neutral">Activity</Badge>
                    </div>
                    <p className="text-xs text-emerald-400/70 mt-0.5 line-clamp-1">{q.description || 'No description'}</p>
                  </div>
                </div>

                <div className="flex flex-nowrap items-center justify-start lg:justify-end gap-2 overflow-x-auto">
                  <Link href={`/professor/subjects/${subjectCode.toLowerCase()}/quests/${encodeURIComponent(q.id)}/edit`}>
                    <Button size="sm" variant="outline" className="text-xs">
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </Button>
                  </Link>
                  <Link href={`/professor/subjects/${subjectCode.toLowerCase()}/grading?questId=${encodeURIComponent(q.id)}`}>
                    <Button size="sm" variant="secondary" className="text-xs">
                      Submissions
                    </Button>
                  </Link>
                  <Link href={`/professor/subjects/${subjectCode.toLowerCase()}/respondents?questId=${encodeURIComponent(q.id)}`}>
                    <Button size="sm" variant="outline" className="text-xs">
                      <Users className="w-3.5 h-3.5" /> Respondents
                    </Button>
                  </Link>
                  <button
                    onClick={() => handleDeleteQuest(q.id, q.title)}
                    disabled={deletingId === q.id}
                    className="p-1.5 rounded-lg text-rose-400/70 hover:text-rose-300 hover:bg-rose-950/50 transition-colors"
                    title="Delete Quest"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="p-12 rounded-2xl bg-[#091f16] border border-dashed border-emerald-800/60 text-center flex flex-col items-center gap-3">
            <FileCode className="w-12 h-12 text-emerald-500/50" />
            <h3 className="text-base font-bold text-white">No Quests Authored Yet</h3>
            <p className="text-xs text-emerald-400/70 max-w-md">
              Create your first optional academic activity for students. Academic submissions and grades are managed separately from Adventure Mode.
            </p>
            <Link href={`/professor/subjects/${subjectCode.toLowerCase()}/quests/new`}>
              <Button size="md" variant="fairy" className="mt-2">
                <PlusCircle className="w-4 h-4" /> Create First Quest
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
