'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, PlusCircle, CheckCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { createNewQuest, fetchAllSubjects } from '@/lib/data-service';
import { CANONICAL_TOPICS } from '@/lib/constants';
import { CANONICAL_SYLLABUS_ALIGNMENTS } from '@/lib/ai/syllabus';

export default function QuestBuilderPage() {
  const params = useParams();
  const router = useRouter();
  const subjectId = (params?.id as string)?.toUpperCase() || 'CP1';

  const subjectTopics = CANONICAL_TOPICS.filter((t) => t.subject_code === subjectId);
  const initialTopicId = subjectTopics[0]?.id || '';
  const initialAlignment = CANONICAL_SYLLABUS_ALIGNMENTS.find((a) => a.topicId === initialTopicId);
  const [selectedTopicId, setSelectedTopicId] = useState(initialTopicId);
  const [syllabusWeek, setSyllabusWeek] = useState<number>(initialAlignment?.weekStart || 1);
  const [difficultyLevel, setDifficultyLevel] = useState<'foundational' | 'intermediate' | 'advanced'>('foundational');
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [maxScore, setMaxScore] = useState(100);
  const [expectedOutput, setExpectedOutput] = useState('');
  const [starterCode, setStarterCode] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !instructions.trim()) {
      setSaveError('Please complete the activity title and instructions.');
      return;
    }
    if (!Number.isFinite(maxScore) || maxScore < 1 || maxScore > 1000) {
      setSaveError('Maximum points must be between 1 and 1000.');
      return;
    }

    setSaving(true);
    setSaveError('');
    try {
      const allSubjects = await fetchAllSubjects();
      const subject = allSubjects.find((item) => item.code.toUpperCase() === subjectId);
      if (!subject) throw new Error(`Subject ${subjectId} could not be found.`);

      const selectedAlignment = CANONICAL_SYLLABUS_ALIGNMENTS.find((a) => a.topicId === selectedTopicId);

      await createNewQuest({
        subject_id: subject.id,
        subject_code: subjectId,
        title: title.trim(),
        description: instructions.trim(),
        quest_type: 'activity',
        interactive_data: {
          exercise_type: 'code_analysis',
          concept_summary: instructions.trim(),
          key_takeaways: selectedAlignment
            ? [
                `${selectedAlignment.cloCode}: ${selectedAlignment.cloStatement}`,
                `Program Competencies: ${selectedAlignment.competencyIds.join(', ')}`,
                `Syllabus Period: ${selectedAlignment.termPeriod.toUpperCase()} (Weeks ${selectedAlignment.weekStart}-${selectedAlignment.weekEnd})`,
              ]
            : [],
          syllabus_topic_id: selectedTopicId || undefined,
          syllabus_week: syllabusWeek,
          clo_code: selectedAlignment?.cloCode,
          competency_ids: selectedAlignment?.competencyIds,
          term_period: selectedAlignment?.termPeriod,
          difficulty_tier: difficultyLevel,
          code_verification: {
            language: subjectId === 'DBM' ? 'sql' : 'cpp',
            starter_code: starterCode,
            required_keywords: [],
            instructions: instructions.trim(),
          },
        } as any,
        xp_reward: 0,
        max_score: maxScore,
        prerequisite_id: null,
        expected_output: expectedOutput.trim() || null,
      });

      setSaved(true);
      window.setTimeout(() => router.push(`/professor/subjects/${subjectId.toLowerCase()}`), 900);
    } catch (error) {
      console.error('Error publishing academic activity:', error);
      setSaveError(error instanceof Error ? error.message : 'Unable to publish this activity.');
    } finally {
      setSaving(false);
    }
  };

  const fieldClass = 'w-full px-3 py-3 bg-[#051811] border border-emerald-900/80 rounded-xl text-sm text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400';

  return (
    <div className="flex flex-col gap-6 max-w-3xl mx-auto">
      <Link href={`/professor/subjects/${subjectId.toLowerCase()}`} className="inline-flex items-center gap-1.5 text-xs text-emerald-400 hover:text-lime-300">
        <ArrowLeft className="w-4 h-4" /> Back to {subjectId} Hub
      </Link>

      <Card glow className="p-6">
        <CardHeader className="border-b-0 pb-0">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="emerald">{subjectId}</Badge>
            <Badge variant="gold">Academic Activity</Badge>
          </div>
          <CardTitle className="text-2xl font-bold flex items-center gap-2">
            <PlusCircle className="w-6 h-6 text-emerald-400" /> Create Activity
          </CardTitle>
          <CardDescription>
            Create one coding activity for enrolled students. Students submit their code directly; you review and assign the points.
          </CardDescription>
        </CardHeader>

        {saved ? (
          <div className="p-8 rounded-2xl bg-emerald-950/80 border border-emerald-400/50 text-center flex flex-col items-center gap-3 mt-6">
            <CheckCircle className="w-12 h-12 text-lime-300" />
            <h3 className="text-xl font-bold text-white">Activity Published!</h3>
            <p className="text-xs text-emerald-300/80">The activity is now available in the {subjectId} student portal.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-5 mt-6">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-emerald-200">Activity Title</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. C++: Creating a Simple Calculator" required className={fieldClass} />
            </div>

            {subjectTopics.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-emerald-200">Syllabus Topic / Realm</label>
                  <select
                    value={selectedTopicId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedTopicId(nextId);
                      const align = CANONICAL_SYLLABUS_ALIGNMENTS.find((a) => a.topicId === nextId);
                      if (align) setSyllabusWeek(align.weekStart);
                    }}
                    className={fieldClass}
                  >
                    {subjectTopics.map((topic) => {
                      const align = CANONICAL_SYLLABUS_ALIGNMENTS.find((a) => a.topicId === topic.id);
                      return (
                        <option key={topic.id} value={topic.id}>
                          {align ? `${align.cloCode} (W${align.weekStart}-W${align.weekEnd}) · ` : ''}
                          {topic.name}
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-emerald-200">Assigned Syllabus Week</label>
                  <select
                    value={syllabusWeek}
                    onChange={(e) => setSyllabusWeek(Number(e.target.value))}
                    className={fieldClass}
                  >
                    {Array.from({ length: 18 }, (_, i) => i + 1).map((week) => (
                      <option key={week} value={week}>
                        Week {week} ({week <= 6 ? 'Prelim' : week <= 12 ? 'Midterm' : 'Finals'})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-emerald-200">Target Mastery Level</label>
                  <select
                    value={difficultyLevel}
                    onChange={(e) => setDifficultyLevel(e.target.value as 'foundational' | 'intermediate' | 'advanced')}
                    className={fieldClass}
                  >
                    <option value="foundational">Foundational (Easy · Novice)</option>
                    <option value="intermediate">Intermediate (Need Practice)</option>
                    <option value="advanced">Advanced (Confident)</option>
                  </select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_180px] gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-emerald-200">Maximum Points</label>
                <input type="number" value={maxScore} onChange={(e) => setMaxScore(Number(e.target.value))} min={1} max={1000} required className={fieldClass} />
              </div>
              <div className="flex flex-col justify-end text-xs text-emerald-400/80 pb-3">
                Students will see this as the possible score. Final points are assigned by the professor.
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-emerald-200">What Students Need to Do</label>
              <textarea rows={6} value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Explain the task clearly, including what the program/query must do." required className={fieldClass} />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-emerald-200">Expected Output</label>
              <textarea rows={5} value={expectedOutput} onChange={(e) => setExpectedOutput(e.target.value)} placeholder="Show an example of the expected program/query result." className={`${fieldClass} font-mono`} />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-emerald-200">Code Workspace Starter</label>
              <textarea rows={9} value={starterCode} onChange={(e) => setStarterCode(e.target.value)} placeholder={subjectId === 'DBM' ? '-- Write your SQL query here' : '// Write your solution here'} spellCheck={false} required className={`${fieldClass} font-mono text-xs`} />
              <p className="text-[11px] text-emerald-500">This is the starting text shown in the student's code editor. No automatic correctness checks are performed.</p>
            </div>

            {saveError && <p role="alert" className="text-xs text-rose-300">{saveError}</p>}

            <div className="pt-4 border-t border-emerald-900/60 flex items-center justify-end gap-3">
              <Link href={`/professor/subjects/${subjectId.toLowerCase()}`}><Button type="button" variant="ghost" size="sm">Cancel</Button></Link>
              <Button type="submit" variant="fairy" isLoading={saving}>Publish Activity</Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}
