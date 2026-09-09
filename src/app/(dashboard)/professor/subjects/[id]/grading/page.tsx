'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CheckSquare, ArrowLeft, Zap, CheckCircle2, FileCode, Clock } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { fetchSubmissions, gradeStudentSubmission, ExtendedSubmission } from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';

export default function GradingHubPage() {
  const params = useParams();
  const subjectId = (params?.id as string)?.toUpperCase() || 'CP1';

  const [submissions, setSubmissions] = useState<ExtendedSubmission[]>([]);
  const [selectedSubmission, setSelectedSubmission] = useState<ExtendedSubmission | null>(null);
  const [loading, setLoading] = useState(true);

  const [score, setScore] = useState<number>(100);
  const [feedback, setFeedback] = useState('Great work!');
  const [committing, setCommitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [awardedXp, setAwardedXp] = useState<number | null>(null);

  const loadSubmissions = useCallback(async () => {
    try {
      const all = await fetchSubmissions(subjectId);
      const pendingOnly = all.filter((s) => s.status === 'pending');
      setSubmissions(pendingOnly);
      if (pendingOnly.length > 0 && (!selectedSubmission || !pendingOnly.find(s => s.id === selectedSubmission.id))) {
        setSelectedSubmission(pendingOnly[0]);
        setScore(pendingOnly[0].maxScore || 100);
      } else if (pendingOnly.length === 0) {
        setSelectedSubmission(null);
      }
    } catch (err) {
      console.error('Error loading submissions:', err);
    } finally {
      setLoading(false);
    }
  }, [subjectId, selectedSubmission]);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  // Real-time listener: when a student submits, immediately show it here!
  useRealtimeSubscription(['SUBMISSIONS_UPDATED', 'ALL_DATA_CLEARED'], () => {
    loadSubmissions();
  });

  const maxScore = selectedSubmission?.maxScore || 100;
  const xpReward = selectedSubmission?.xpReward || 100;
  const previewXp = Math.round(Math.min(1, Math.max(0, score / maxScore)) * xpReward);

  const handleGradeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubmission) return;
    setCommitting(true);

    try {
      const res = await gradeStudentSubmission({
        submission_id: selectedSubmission.id,
        score,
        max_score: maxScore,
        xp_reward: xpReward,
        feedback,
        student_id: selectedSubmission.student_id,
        student_name: selectedSubmission.studentName,
        quest_title: selectedSubmission.questTitle,
      });

      setAwardedXp(res.xpEarned);
      setSaved(true);
      await loadSubmissions();
    } catch (err) {
      console.error('Error committing grade:', err);
    } finally {
      setCommitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href={`/professor/subjects/${subjectId.toLowerCase()}`}
          className="inline-flex items-center gap-1.5 text-xs text-emerald-400 hover:text-lime-300 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to {subjectId} Hub
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-[#0d2a1f] to-[#081a13] border border-emerald-500/30">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2">
            <CheckSquare className="w-7 h-7 text-amber-400" />
            {subjectId} Grading Hub
          </h1>
          <p className="text-xs sm:text-sm text-emerald-400/80 mt-1">
            Review student code submissions in real-time and award XP that updates student progress immediately.
          </p>
        </div>

        <Badge variant="emerald" size="md">{submissions.length} Pending</Badge>
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs text-emerald-400">Loading incoming submissions...</div>
      ) : submissions.length > 0 && selectedSubmission ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Submissions queue selector if multiple */}
          {submissions.length > 1 && (
            <div className="lg:col-span-3 flex items-center gap-2 overflow-x-auto pb-2">
              <span className="text-xs text-emerald-400 font-bold shrink-0">Queue:</span>
              {submissions.map((sub, idx) => (
                <button
                  key={sub.id}
                  onClick={() => {
                    setSelectedSubmission(sub);
                    setScore(sub.maxScore || 100);
                    setSaved(false);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                    selectedSubmission.id === sub.id
                      ? 'bg-emerald-600 text-white shadow-sm ring-1 ring-emerald-400'
                      : 'bg-emerald-950/60 text-emerald-300 border border-emerald-900 hover:border-emerald-700'
                  }`}
                >
                  #{idx + 1} {sub.studentName || 'Student'} ({sub.questTitle || 'Quest'})
                </button>
              ))}
            </div>
          )}

          {/* Code & Submission Viewer */}
          <Card className="lg:col-span-2 p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-emerald-900/60 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-950/80 border border-emerald-500/30 flex items-center justify-center font-bold text-xs text-emerald-200">
                  {(selectedSubmission.studentName || 'ST').substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">{selectedSubmission.studentName || 'Student'}</h3>
                  <p className="text-xs text-emerald-400/70">{selectedSubmission.questTitle || 'Quest Submission'}</p>
                </div>
              </div>
              <span className="text-xs text-emerald-500/60 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                {new Date(selectedSubmission.submitted_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>

            <div>
              <span className="text-xs font-semibold text-emerald-300 mb-2 flex items-center gap-1.5">
                <FileCode className="w-4 h-4 text-emerald-400" /> Student Solution Response
              </span>
              <pre className="p-4 bg-[#051811] border border-emerald-900/80 rounded-xl text-xs font-mono text-emerald-100 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                <code>{selectedSubmission.content}</code>
              </pre>
            </div>
          </Card>

          {/* Grading Panel */}
          <Card glow className="p-6 flex flex-col justify-between">
            <div>
              <CardHeader className="border-b-0 pb-0">
                <CardTitle className="text-base flex items-center gap-2">
                  <Zap className="w-4 h-4 text-yellow-400" />
                  Score & Reward
                </CardTitle>
                <CardDescription>Assign score out of {maxScore}</CardDescription>
              </CardHeader>

              {saved ? (
                <div className="mt-6 p-6 rounded-2xl bg-emerald-950/90 border border-emerald-400/60 text-center flex flex-col items-center gap-3">
                  <CheckCircle2 className="w-10 h-10 text-lime-300 animate-bounce" />
                  <h4 className="text-base font-bold text-white">Grade Saved & XP Dispatched!</h4>
                  <div className="p-3 rounded-xl bg-[#061710] border border-emerald-950 w-full text-xs flex flex-col gap-1">
                    <span className="text-emerald-400">Awarded to Student</span>
                    <span className="text-lg font-black text-lime-300">+{awardedXp} XP</span>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setSaved(false);
                      loadSubmissions();
                    }}
                    className="mt-2 w-full"
                  >
                    Grade Next Submission
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleGradeSubmit} className="mt-4 flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-emerald-200">Score (0 - {maxScore})</label>
                    <input
                      type="number"
                      value={score}
                      onChange={(e) => setScore(Number(e.target.value))}
                      min={0}
                      max={maxScore}
                      required
                      className="w-full px-3 py-2 bg-[#051811] border border-emerald-900/80 rounded-xl text-lg font-mono font-bold text-emerald-100 focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#061710] border border-emerald-900/60 flex flex-col gap-1.5">
                    <span className="text-[10px] uppercase font-bold text-emerald-400">Reward Engine Calculation</span>
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-emerald-300">({score} / {maxScore}) × {xpReward} XP</span>
                      <span className="font-extrabold text-lime-300 text-sm">+{previewXp} XP</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-emerald-200">Feedback</label>
                    <textarea
                      rows={3}
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      className="w-full p-2.5 bg-[#051811] border border-emerald-900/80 rounded-xl text-xs text-emerald-100 focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  <Button type="submit" variant="fairy" className="w-full mt-2" isLoading={committing}>
                    Commit Grade & Award XP
                  </Button>
                </form>
              )}
            </div>
          </Card>
        </div>
      ) : (
        <Card className="p-12 text-center flex flex-col items-center gap-3">
          <CheckSquare className="w-12 h-12 text-emerald-500/50" />
          <h3 className="text-base font-bold text-white">No Pending Submissions</h3>
          <p className="text-xs text-emerald-400/70 max-w-md">
            When students submit quest work in the Student Portal, their answers will appear here in REAL-TIME ready for evaluation!
          </p>
        </Card>
      )}
    </div>
  );
}
