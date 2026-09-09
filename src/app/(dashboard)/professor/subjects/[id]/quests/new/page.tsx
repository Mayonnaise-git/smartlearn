'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Sparkles, PlusCircle, CheckCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { createNewQuest, fetchQuestsForSubject, fetchAllSubjects } from '@/lib/data-service';

export default function QuestBuilderPage() {
  const params = useParams();
  const router = useRouter();
  const subjectId = (params?.id as string)?.toUpperCase() || 'CP1';

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [questType, setQuestType] = useState<'assignment' | 'quiz' | 'activity' | 'exam'>('assignment');
  const [xpReward, setXpReward] = useState(100);
  const [maxScore, setMaxScore] = useState(100);
  const [prerequisiteId, setPrerequisiteId] = useState('');
  const [existingQuests, setExistingQuests] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    async function loadPrereqs() {
      const quests = await fetchQuestsForSubject(subjectId);
      setExistingQuests(quests);
    }
    loadPrereqs();
  }, [subjectId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);

    try {
      const allSubs = await fetchAllSubjects();
      const matched = allSubs.find((s) => s.code.toUpperCase() === subjectId.toUpperCase());
      const realSubjectId = matched ? matched.id : subjectId;

      await createNewQuest({
        subject_id: realSubjectId,
        subject_code: subjectId,
        title: title.trim(),
        description: description.trim(),
        quest_type: questType,
        xp_reward: xpReward,
        max_score: maxScore,
        prerequisite_id: prerequisiteId || null,
      });

      setSaved(true);
      setTimeout(() => {
        router.push(`/professor/subjects/${subjectId.toLowerCase()}`);
      }, 1000);
    } catch (err) {
      console.error('Error saving quest:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-3xl mx-auto">
      <div>
        <Link
          href={`/professor/subjects/${subjectId.toLowerCase()}`}
          className="inline-flex items-center gap-1.5 text-xs text-emerald-400 hover:text-lime-300 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to {subjectId} Hub
        </Link>
      </div>

      <Card glow className="p-6">
        <CardHeader className="border-b-0 pb-0">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="emerald">{subjectId}</Badge>
            <Badge variant="gold">Reward Engine Linked</Badge>
          </div>
          <CardTitle className="text-2xl font-bold flex items-center gap-2">
            <PlusCircle className="w-6 h-6 text-emerald-400" />
            Create Gamified Quest
          </CardTitle>
          <CardDescription>
            Author a new learning quest with XP incentives and prerequisite node rules for the student Progress Map.
          </CardDescription>
        </CardHeader>

        {saved ? (
          <div className="p-8 rounded-2xl bg-emerald-950/80 border border-emerald-400/50 text-center flex flex-col items-center gap-3 mt-6">
            <CheckCircle className="w-12 h-12 text-lime-300 animate-bounce" />
            <h3 className="text-xl font-bold text-white">Quest Published in Real-Time!</h3>
            <p className="text-xs text-emerald-300/80">
              Quest node added to the {subjectId} Progress Map. Synchronized across student and admin portals. Redirecting...
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-5 mt-6">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-emerald-200">Quest Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Binary Search Tree Traversals & Rotations"
                required
                className="w-full px-3 py-2 bg-[#051811] border border-emerald-900/80 rounded-xl text-sm text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-emerald-200">Quest Type</label>
                <select
                  value={questType}
                  onChange={(e) => setQuestType(e.target.value as any)}
                  className="w-full px-3 py-2 bg-[#051811] border border-emerald-900/80 rounded-xl text-sm text-emerald-100 focus:outline-none focus:border-emerald-400"
                >
                  <option value="assignment">Assignment (Code Submission)</option>
                  <option value="quiz">Quiz</option>
                  <option value="activity">Hands-on Lab Activity</option>
                  <option value="exam">Major Exam / Boss Fight</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-emerald-200">Prerequisite Quest</label>
                <select
                  value={prerequisiteId}
                  onChange={(e) => setPrerequisiteId(e.target.value)}
                  className="w-full px-3 py-2 bg-[#051811] border border-emerald-900/80 rounded-xl text-sm text-emerald-100 focus:outline-none focus:border-emerald-400"
                >
                  <option value="">None (Root Node - Immediately Unlocked)</option>
                  {existingQuests.map((q, idx) => (
                    <option key={q.id} value={q.id}>
                      Quest #{idx + 1}: {q.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-emerald-200">XP Reward</label>
                <div className="relative">
                  <Sparkles className="w-4 h-4 text-yellow-400 absolute left-3 top-3" />
                  <input
                    type="number"
                    value={xpReward}
                    onChange={(e) => setXpReward(Number(e.target.value))}
                    min={10}
                    max={1000}
                    required
                    className="w-full pl-9 pr-3 py-2 bg-[#051811] border border-emerald-900/80 rounded-xl text-sm text-emerald-100 focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-emerald-200">Max Score (Rubric Base)</label>
                <input
                  type="number"
                  value={maxScore}
                  onChange={(e) => setMaxScore(Number(e.target.value))}
                  min={10}
                  max={100}
                  required
                  className="w-full px-3 py-2 bg-[#051811] border border-emerald-900/80 rounded-xl text-sm text-emerald-100 focus:outline-none focus:border-emerald-400"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-emerald-200">Quest Description & Instructions</label>
              <textarea
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe mission objectives, technical specifications, and expected output..."
                required
                className="w-full p-3 bg-[#051811] border border-emerald-900/80 rounded-xl text-sm text-emerald-100 focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div className="pt-4 border-t border-emerald-900/60 flex items-center justify-end gap-3">
              <Link href={`/professor/subjects/${subjectId.toLowerCase()}`}>
                <Button type="button" variant="ghost" size="sm">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" variant="fairy" isLoading={saving}>
                Publish Quest Live
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}
