'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Compass, Lock, CheckCircle2, ArrowRight, Sparkles, Clock, FileCode, ArrowLeft } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Subject, Quest } from '@/types';
import { fetchAllSubjects, fetchQuestsForSubject, fetchSubmissions, ExtendedSubmission } from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';
import { useProfile } from '@/hooks/useProfile';

export default function ProgressMapPage() {
  const params = useParams();
  const subjectId = (params?.id as string)?.toUpperCase() || 'CP1';
  const { profile } = useProfile();

  const [subject, setSubject] = useState<Subject | null>(null);
  const [quests, setQuests] = useState<Quest[]>([]);
  const [submissions, setSubmissions] = useState<ExtendedSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [allSubs, subjectQuests, subsData] = await Promise.all([
        fetchAllSubjects(),
        fetchQuestsForSubject(subjectId),
        fetchSubmissions(subjectId, profile?.id),
      ]);

      const mySubs = profile?.id
        ? subsData.filter((s) => s.student_id === profile.id)
        : subsData;

      const matched = allSubs.find((s) => s.code.toUpperCase() === subjectId.toUpperCase());
      setSubject(matched || {
        id: subjectId.toLowerCase(),
        code: subjectId,
        name: `${subjectId} Course`,
        description: 'Subject learning progression path',
        professor_id: 'prof_1',
        created_at: new Date().toISOString(),
      });
      setQuests(subjectQuests);
      setSubmissions(mySubs);
    } catch (err) {
      console.error('Error loading progress map:', err);
    } finally {
      setLoading(false);
    }
  }, [subjectId, profile?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time listener: reload when quests or submissions change
  useRealtimeSubscription(['QUESTS_UPDATED', 'SUBMISSIONS_UPDATED', 'ALL_DATA_CLEARED'], () => {
    loadData();
  });

  const submissionMap = new Map<string, ExtendedSubmission>();
  submissions.forEach((s) => submissionMap.set(s.quest_id, s));

  // Determine quest progression node status
  const questNodes = quests.map((q, idx) => {
    const sub = submissionMap.get(q.id);
    let status: 'completed' | 'submitted' | 'unlocked' | 'locked' = 'unlocked';
    let score = sub?.score;

    if (sub && (sub.status === 'approved' || sub.status === 'graded')) {
      status = 'completed';
    } else if (sub && sub.status === 'pending') {
      status = 'submitted';
    } else if (idx > 0) {
      // Check if previous quest was completed
      const prevQuest = quests[idx - 1];
      const prevSub = submissionMap.get(prevQuest.id);
      if (!prevSub || prevSub.status !== 'approved') {
        status = 'locked';
      }
    }

    return {
      quest: q,
      order: idx + 1,
      status,
      score,
      sub,
    };
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/student"
          className="inline-flex items-center gap-1.5 text-xs text-emerald-400 hover:text-lime-300 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Student Dashboard
        </Link>
      </div>

      {/* Subject Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-[#0d2a1f] to-[#081a13] border border-emerald-500/30">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-950/90 border border-emerald-400/40 flex items-center justify-center font-mono font-extrabold text-lg text-lime-300 shadow-fairy-glow">
            {subject?.code || subjectId}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-white">{subject?.name || `${subjectId} Progress Map`}</h1>
              <Badge variant="emerald">Live Tree</Badge>
            </div>
            <p className="text-xs text-emerald-300/80 mt-1 max-w-xl">
              {subject?.description || 'Follow the interactive quest node tree to master course competencies and earn XP.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/student/leaderboard">
            <Button size="sm" variant="secondary">
              Subject Rankings
            </Button>
          </Link>
        </div>
      </div>

      {/* Progress Map Interactive Tree */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-emerald-100 flex items-center gap-2">
            <Compass className="w-5 h-5 text-emerald-400" />
            Interactive Progress Map & Skill Tree ({questNodes.length})
          </h2>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-emerald-400">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Completed
            </span>
            <span className="flex items-center gap-1.5 text-amber-300">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Pending Review
            </span>
            <span className="flex items-center gap-1.5 text-lime-300">
              <span className="w-2.5 h-2.5 rounded-full bg-lime-400 animate-pulse" /> Ready
            </span>
            <span className="flex items-center gap-1.5 text-emerald-600/70">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-950 border border-emerald-800" /> Locked
            </span>
          </div>
        </div>

        {/* Node Tree Container */}
        {loading ? (
          <div className="p-12 text-center text-xs text-emerald-400">Loading progress map nodes...</div>
        ) : questNodes.length > 0 ? (
          <div className="relative flex flex-col gap-6 py-4">
            {questNodes.map((node, index) => {
              const isCompleted = node.status === 'completed';
              const isSubmitted = node.status === 'submitted';
              const isUnlocked = node.status === 'unlocked';
              const isLocked = node.status === 'locked';

              return (
                <div key={node.quest.id} className="relative flex items-center gap-4 group">
                  {/* Visual Connector Line */}
                  {index < questNodes.length - 1 && (
                    <div
                      className={`absolute left-6 top-12 bottom-[-24px] w-0.5 z-0 ${
                        isCompleted ? 'bg-emerald-500' : 'bg-emerald-950'
                      }`}
                    />
                  )}

                  {/* Node Icon */}
                  <div
                    className={`relative z-10 w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-sm transition-all duration-300 ${
                      isCompleted
                        ? 'bg-emerald-600 text-white shadow-fairy-glow border border-emerald-400'
                        : isSubmitted
                        ? 'bg-amber-900/80 text-amber-300 border border-amber-500/50'
                        : isUnlocked
                        ? 'bg-gradient-to-tr from-lime-400 to-emerald-400 text-darkbg-900 shadow-fairy-glow animate-float border border-lime-200'
                        : 'bg-[#0a1f17] text-emerald-600/60 border border-emerald-900/60'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-6 h-6" />
                    ) : isSubmitted ? (
                      <Clock className="w-6 h-6 animate-spin-slow" />
                    ) : isUnlocked ? (
                      <Sparkles className="w-6 h-6" />
                    ) : (
                      <Lock className="w-5 h-5" />
                    )}
                  </div>

                  {/* Quest Card */}
                  <Card
                    glow={isUnlocked}
                    className={`flex-1 p-4 transition-all ${
                      isLocked ? 'opacity-60 bg-[#081a13]/60' : 'hover:border-emerald-400/50'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
                            Quest #{node.order}
                          </span>
                          <Badge
                            variant={
                              isCompleted ? 'emerald' : isSubmitted ? 'gold' : isUnlocked ? 'gold' : 'neutral'
                            }
                          >
                            +{node.quest.xp_reward} XP
                          </Badge>
                          <Badge variant="neutral">{node.quest.quest_type}</Badge>
                        </div>
                        <h3 className="text-base font-bold text-emerald-100">{node.quest.title}</h3>
                        <p className="text-xs text-emerald-400/70 mt-0.5 line-clamp-1">
                          {node.quest.description || 'No description provided.'}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        {isCompleted && (
                          <div className="text-right">
                            <span className="text-xs font-bold text-emerald-400">Score: {node.score}%</span>
                            <p className="text-[10px] text-emerald-500/60">XP Claimed</p>
                          </div>
                        )}

                        {isSubmitted && (
                          <div className="inline-flex items-center gap-1.5 text-xs text-amber-300 font-semibold px-3 py-1.5 rounded-xl bg-amber-950/40 border border-amber-500/30">
                            <Clock className="w-3.5 h-3.5" /> Pending Grading
                          </div>
                        )}

                        {isUnlocked && (
                          <Link href={`/student/subjects/${subjectId.toLowerCase()}/quests/${node.quest.id}`}>
                            <Button size="sm" variant="fairy">
                              Enter Quest <ArrowRight className="w-3.5 h-3.5" />
                            </Button>
                          </Link>
                        )}

                        {isLocked && (
                          <div className="inline-flex items-center gap-1.5 text-xs text-emerald-600/70 font-semibold px-3 py-1.5 rounded-xl bg-emerald-950/30 border border-emerald-950">
                            <Lock className="w-3.5 h-3.5" /> Complete prior quest first
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-12 rounded-2xl bg-[#091f16] border border-dashed border-emerald-800/60 text-center flex flex-col items-center gap-3">
            <FileCode className="w-12 h-12 text-emerald-500/50" />
            <h3 className="text-base font-bold text-white">No Quests Published Yet</h3>
            <p className="text-xs text-emerald-400/70 max-w-md">
              The professor has not yet published quests for {subjectId}. Switch to the <strong>Professor Portal</strong> to author quests and see them appear here in real time!
            </p>
            <Link href={`/professor/subjects/${subjectId.toLowerCase()}/quests/new`}>
              <Button size="sm" variant="fairy" className="mt-2">
                Author Quest as Professor →
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
