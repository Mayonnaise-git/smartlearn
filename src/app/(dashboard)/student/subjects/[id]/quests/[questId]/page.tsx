'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Upload, CheckCircle, Clock, FileCode, Zap, Sparkles } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useProfile } from '@/hooks/useProfile';
import {
  fetchQuestsForSubject,
  fetchSubmissions,
  submitStudentQuestSolution,
  ExtendedSubmission,
} from '@/lib/data-service';

export default function QuestDetailPage() {
  const params = useParams();
  const router = useRouter();
  const subjectId = (params?.id as string)?.toUpperCase() || 'CP1';
  const questId = params?.questId as string;
  const { profile } = useProfile();

  const [quest, setQuest] = useState<any | null>(null);
  const [existingSub, setExistingSub] = useState<ExtendedSubmission | null>(null);
  const [answerText, setAnswerText] = useState(`// Student Solution
#include <iostream>

int main() {
    std::cout << "Hello CITCS SmartLearn!" << std::endl;
    return 0;
}`);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadQuest() {
      try {
        const [quests, subs] = await Promise.all([
          fetchQuestsForSubject(subjectId),
          fetchSubmissions(subjectId),
        ]);

        const targetQuest = quests.find((q) => q.id === questId);
        if (targetQuest) {
          setQuest(targetQuest);
        } else {
          // Fallback if accessed directly
          setQuest({
            id: questId,
            title: 'Foundational Quest Assignment',
            description: 'Implement the algorithm specification according to CITCS course standards.',
            quest_type: 'assignment',
            xp_reward: 100,
            max_score: 100,
          });
        }

        const mySub = subs.find((s) => s.quest_id === questId);
        if (mySub) {
          setExistingSub(mySub);
          setAnswerText(mySub.content);
        }
      } catch (err) {
        console.error('Error loading quest:', err);
      } finally {
        setLoading(false);
      }
    }

    loadQuest();
  }, [subjectId, questId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answerText.trim()) return;
    setSubmitting(true);

    try {
      const studentName = profile?.display_name || profile?.email?.split('@')[0] || 'Student Adventurer';
      const studentId = profile?.id || 'sim_student_1';

      await submitStudentQuestSolution({
        quest_id: quest?.id || questId,
        quest_title: quest?.title || 'Quest Submission',
        subject_code: subjectId,
        student_id: studentId,
        student_name: studentName,
        content: answerText,
        max_score: quest?.max_score || 100,
        xp_reward: quest?.xp_reward || 100,
      });

      setSubmitted(true);
    } catch (err) {
      console.error('Error submitting quest:', err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-12 text-center text-xs text-emerald-400">
        Loading quest brief...
      </div>
    );
  }

  const isGraded = existingSub && (existingSub.status === 'approved' || existingSub.status === 'graded');

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto">
      {/* Back Link */}
      <div>
        <Link
          href={`/student/subjects/${subjectId.toLowerCase()}`}
          className="inline-flex items-center gap-1.5 text-xs text-emerald-400 hover:text-lime-300 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to {subjectId} Progress Map
        </Link>
      </div>

      {/* Quest Header Card */}
      <Card glow className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <Badge variant="emerald">{subjectId}</Badge>
              <Badge variant="neutral">{quest?.quest_type || 'assignment'}</Badge>
              <Badge variant="gold">+{quest?.xp_reward || 100} XP Potential</Badge>
            </div>
            <h1 className="text-2xl font-bold text-white">{quest?.title}</h1>
            <p className="text-xs text-emerald-400/80 mt-1 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-amber-400" /> Max Score: {quest?.max_score || 100} pts
            </p>
          </div>

          <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-center">
            <span className="text-[10px] uppercase font-bold text-emerald-400">XP Bounty</span>
            <div className="text-2xl font-black text-lime-300">+{quest?.xp_reward || 100} XP</div>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-emerald-900/60">
          <h3 className="text-sm font-bold text-emerald-200 mb-2">Quest Mission Brief</h3>
          <p className="text-xs sm:text-sm text-emerald-300/80 leading-relaxed">
            {quest?.description || 'Implement the solution code as required by your instructor.'}
          </p>
        </div>
      </Card>

      {/* Submission Form / Result */}
      <Card className="p-6">
        <CardHeader className="border-b-0 pb-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <FileCode className="w-5 h-5 text-emerald-400" />
            Your Submission
          </CardTitle>
          <CardDescription>Enter your code solution or textual response for the professor to evaluate</CardDescription>
        </CardHeader>

        {isGraded ? (
          <div className="p-6 rounded-2xl bg-emerald-950/80 border border-emerald-400/50 text-center flex flex-col items-center gap-3 mt-4">
            <div className="w-12 h-12 rounded-full bg-emerald-600/30 border border-emerald-400 flex items-center justify-center text-emerald-300 shadow-fairy-glow">
              <CheckCircle className="w-6 h-6 text-lime-300" />
            </div>
            <h3 className="text-lg font-bold text-white">Quest Graded & Approved!</h3>
            <div className="p-3 rounded-xl bg-[#061710] border border-emerald-950 text-xs flex items-center gap-4">
              <span className="text-emerald-400">Score: <strong className="text-white text-sm">{existingSub.score}%</strong></span>
              <span className="text-lime-300 font-bold">XP Awarded: +{existingSub.xp_awarded} XP</span>
            </div>
            {existingSub.grade_notes && (
              <p className="text-xs text-emerald-300/80 italic">
                Professor Feedback: &ldquo;{existingSub.grade_notes}&rdquo;
              </p>
            )}
            <Link href={`/student/subjects/${subjectId.toLowerCase()}`}>
              <Button size="sm" variant="primary" className="mt-2">
                Return to Progress Map
              </Button>
            </Link>
          </div>
        ) : submitted || (existingSub && existingSub.status === 'pending') ? (
          <div className="p-6 rounded-2xl bg-amber-950/40 border border-amber-500/40 text-center flex flex-col items-center gap-3 mt-4">
            <div className="w-12 h-12 rounded-full bg-amber-600/20 border border-amber-500 flex items-center justify-center text-amber-300">
              <CheckCircle className="w-6 h-6 text-amber-300" />
            </div>
            <h3 className="text-lg font-bold text-white">Solution Submitted in Real-Time!</h3>
            <p className="text-xs text-emerald-300/80 max-w-md">
              Your submission has been broadcast live to the <strong>Professor Portal</strong>. Switch to the Professor Portal to grade it and award XP!
            </p>
            <div className="flex items-center gap-3 mt-2">
              <Link href={`/professor/subjects/${subjectId.toLowerCase()}/grading`}>
                <Button size="sm" variant="fairy">
                  Open Professor Grading Hub →
                </Button>
              </Link>
              <Link href={`/student/subjects/${subjectId.toLowerCase()}`}>
                <Button size="sm" variant="secondary">
                  Back to Progress Map
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-4">
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-emerald-200">Solution Code / Text Response</label>
              <textarea
                rows={10}
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                required
                className="w-full p-4 bg-[#051811] border border-emerald-900/80 rounded-xl text-xs font-mono text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 border-t border-emerald-900/60">
              <div className="text-xs text-emerald-400/70">
                ⚡ <em>Changes will appear in the Professor Grading Hub in real-time.</em>
              </div>
              <Button type="submit" isLoading={submitting} variant="fairy">
                Submit Quest Solution <Upload className="w-4 h-4" />
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}
