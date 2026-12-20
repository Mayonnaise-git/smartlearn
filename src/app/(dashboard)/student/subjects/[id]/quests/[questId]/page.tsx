'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft, BookOpen, CheckCircle, Clock, Code2, FileCode,
  Lightbulb, Lock, RotateCcw, Send, Sparkles, Trophy, XCircle, Zap
} from 'lucide-react';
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
import { CANONICAL_INTERVENTION_QUESTS } from '@/lib/constants';
import { evaluateWeeklyQuestSlots, loadSyllabusConfig } from '@/lib/ai/syllabus-service';

type QuizQuestion = {
  id: string;
  question: string;
  options: string[];
  correct_option_index: number;
  explanation: string;
};

type InteractiveData = {
  exercise_type?: string;
  concept_summary?: string;
  key_takeaways?: string[];
  quiz_questions?: QuizQuestion[];
  code_verification?: {
    language?: string;
    starter_code?: string;
    required_keywords?: string[];
    solution_hint?: string;
    sample_solution?: string;
    task_context?: string;
    instructions?: string;
    requirements?: string[];
    example_input?: string;
    example_output?: string;
  };
};

function normalize(value: unknown): string {
  return String(value ?? '').trim().toLowerCase();
}

export default function QuestDetailPage() {
  const params = useParams();
  const subjectId = (params?.id as string)?.toUpperCase() || 'CP1';
  const questId = params?.questId as string;
  const { profile } = useProfile();

  const [quest, setQuest] = useState<any | null>(null);
  const [existingSub, setExistingSub] = useState<ExtendedSubmission | null>(null);
  const [answerText, setAnswerText] = useState('');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [showQuizFeedback, setShowQuizFeedback] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [questAccessState, setQuestAccessState] = useState<'open' | 'locked' | 'closed'>('open');
  const [questAccessReason, setQuestAccessReason] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadQuest() {
      setLoading(true);
      setExistingSub(null);
      setSubmitted(false);
      setSelectedAnswers({});
      setShowQuizFeedback(false);
      setShowHint(false);
      setSubmitError('');

      try {
        const submissionsPromise = profile?.id
          ? fetchSubmissions(subjectId, profile.id)
          : Promise.resolve([] as ExtendedSubmission[]);

        const [quests, subs, loadedSyllabus] = await Promise.all([
          fetchQuestsForSubject(subjectId),
          submissionsPromise,
          loadSyllabusConfig(),
        ]);

        if (cancelled) return;

        const targetQuest = quests.find((q: any) => q.id === questId);
        const fallbackQuest = {
          id: questId,
          title: 'Foundational Quest Assignment',
          description: 'Complete the activity according to the mission instructions.',
          quest_type: 'assignment',
          xp_reward: 0,
          max_score: 100,
        };
        const loadedQuest = targetQuest || fallbackQuest;

        // Supabase quest rows are authoritative for IDs and rewards. The
        // canonical constants provide the interactive lesson content when a
        // database row does not include interactive_data.
        const canonical = CANONICAL_INTERVENTION_QUESTS.find((item: any) =>
          normalize(item.title) === normalize(loadedQuest.title) ||
          ((loadedQuest as any).topic_id && item.topic_id === (loadedQuest as any).topic_id)
        ) as any;

        setQuest({
          ...loadedQuest,
          interactive_data: (loadedQuest as any).interactive_data || canonical?.interactive_data || null,
          topic_name: (loadedQuest as any).topic_name || canonical?.topic_name,
          topic_id: (loadedQuest as any).topic_id || canonical?.topic_id,
        } as any);

        // Enforce professor realm Lock / Close and weekly schedule on direct URL access
        const slots = evaluateWeeklyQuestSlots({
          quests: quests.length > 0 ? quests : [loadedQuest as any],
          alignments: loadedSyllabus.alignments,
          syllabusWindow: loadedSyllabus.window,
          getSubjectCode: () => subjectId,
        });
        const matchedSlot = slots.find((s) => s.quest.id === (loadedQuest.id || questId));
        if (matchedSlot) {
          setQuestAccessState(matchedSlot.accessState);
          setQuestAccessReason(matchedSlot.statusReason);
        } else {
          setQuestAccessState('open');
          setQuestAccessReason(null);
        }

        const mySub = profile?.id
          ? subs.find((s) => s.quest_id === questId && s.student_id === profile.id)
          : undefined;

        if (mySub) {
          setExistingSub(mySub);
          setAnswerText(mySub.content || '');
        } else {
          const codeStarter = (loadedQuest as any).interactive_data?.code_verification?.starter_code || canonical?.interactive_data?.code_verification?.starter_code;
          setAnswerText(codeStarter || '// Write your solution here');
        }
      } catch (err) {
        if (!cancelled) console.error('Error loading quest:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadQuest();
    return () => { cancelled = true; };
  }, [subjectId, questId, profile?.id]);

  const interactiveData = quest?.interactive_data as InteractiveData | undefined;
  const questType = normalize(quest?.quest_type);
  const isQuizQuest = questType === 'quiz';
  const questions = interactiveData?.quiz_questions || [];
  // A quiz is a question-only assessment. Ignore any stale/accidentally attached
  // code_verification payload so it cannot show a coding editor or manual review.
  const codeChallenge = isQuizQuest ? undefined : interactiveData?.code_verification;
  const isInteractive = Boolean(interactiveData && (questions.length > 0 || codeChallenge));
  const isGraded = existingSub && (existingSub.status === 'approved' || existingSub.status === 'graded');
  const isPending = existingSub?.status === 'pending';

  const quizCorrectCount = useMemo(
    () => questions.filter((q) => selectedAnswers[q.id] === q.correct_option_index).length,
    [questions, selectedAnswers]
  );
  const allQuestionsAnswered = questions.length > 0 && questions.every((q) => selectedAnswers[q.id] !== undefined);
  const quizPassed = questions.length === 0 || (allQuestionsAnswered && quizCorrectCount === questions.length);
  // Quizzes can be submitted after all answers have been checked, even when
  // some answers are incorrect; the professor evaluates the submitted result.
  const quizReadyToSubmit = isQuizQuest && questions.length > 0 && allQuestionsAnswered && showQuizFeedback;
  const requiredKeywords = codeChallenge?.required_keywords || [];
  // Ignore C/C++ comments so TODO examples do not satisfy the code checks.
  // This is a lightweight text check, not a compiler or runtime verifier.
  const codeWithoutComments = answerText
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/.*$/gm, ' ');
  const hasRequiredCodeToken = (keyword: string) => {
    const normalizedKeyword = keyword.trim().toLowerCase();

    // A primitive type only counts when it declares a variable, not when it
    // appears in the main() function signature.
    if (normalizedKeyword === 'int' || normalizedKeyword === 'char' ||
        normalizedKeyword === 'float' || normalizedKeyword === 'double' ||
        normalizedKeyword === 'string' || normalizedKeyword === 'bool') {
      const typePattern = new RegExp(
        `\\b${normalizedKeyword}\\s+(?!main\\b)[A-Za-z_]\\w*\\s*(?:=|;|,|\\[)`,
        'i'
      );
      return typePattern.test(codeWithoutComments);
    }

    // Match required expressions without requiring identical formatting.
    // Whitespace between identifier words remains meaningful, while spacing
    // around operators and punctuation is optional (e.g. price*quantity and
    // price * quantity are treated the same).
    const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    let pattern = '';
    for (let index = 0; index < keyword.trim().length; index += 1) {
      const character = keyword.trim()[index];
      if (/\s/.test(character)) {
        const previous = keyword.trim()[index - 1] || '';
        const next = keyword.trim()[index + 1] || '';
        const betweenIdentifierWords = /[A-Za-z0-9_]/.test(previous) && /[A-Za-z0-9_]/.test(next);
        pattern += betweenIdentifierWords ? '\\s+' : '\\s*';
      } else {
        pattern += escapeRegex(character);
      }
    }
    const startsWithIdentifier = /^[A-Za-z0-9_]/.test(keyword.trim());
    const endsWithIdentifier = /[A-Za-z0-9_]$/.test(keyword.trim());
    return new RegExp(
      `${startsWithIdentifier ? '\\b' : ''}${pattern}${endsWithIdentifier ? '\\b' : ''}`,
      'i'
    ).test(codeWithoutComments);
  };

  const codePassed = !codeChallenge || requiredKeywords.every(hasRequiredCodeToken);
  const activityPassed = isQuizQuest ? quizReadyToSubmit : true;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isQuizQuest && !quizReadyToSubmit) {
      setSubmitError('Answer all quiz questions and select Check Answers before submitting.');
      return;
    }
    if (!isQuizQuest && !answerText.trim()) {
      setSubmitError('Please complete the coding challenge before submitting.');
      return;
    }
    if (!profile?.id) {
      setSubmitError('Your student profile is still loading. Please wait a moment and try again.');
      return;
    }
    if (isQuizQuest && !activityPassed) {
      setSubmitError(isQuizQuest
        ? 'Answer all quiz questions and select Check Answers before submitting.'
        : 'Complete every quiz question correctly and pass the code checks before submitting.');
      return;
    }

    setSubmitError('');
    setSubmitting(true);
    try {
      const quizRecord = questions.map((q) => {
        const selected = selectedAnswers[q.id];
        return `${q.question}\nYour answer: ${q.options[selected] ?? 'Not answered'}\nCorrect answer: ${q.options[q.correct_option_index]}`;
      }).join('\n\n');

      const content = isQuizQuest
        ? `SMARTLEARN ACADEMIC QUIZ\n${quest?.title}\n\nQUIZ RESULTS\n${quizRecord}\n\nScore: ${quizCorrectCount}/${questions.length}`
        : `ACTIVITY SUBMISSION\n${quest?.title}\n\nSTUDENT CODE / ANSWER\n${answerText}`;

      await submitStudentQuestSolution({
        quest_id: quest?.id || questId,
        quest_title: quest?.title || 'Quest Submission',
        subject_code: subjectId,
        student_id: profile.id,
        student_name: profile.display_name || profile.email?.split('@')[0] || 'Student Adventurer',
        content,
        max_score: quest?.max_score || 100,
        xp_reward: 0,
      });
      setSubmitted(true);
    } catch (err) {
      console.error('Error submitting quest:', err);
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit your quest right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetQuiz = () => {
    setSelectedAnswers({});
    setShowQuizFeedback(false);
    setSubmitError('');
  };

  if (loading) {
    return <div className="max-w-4xl mx-auto p-12 text-center text-xs text-emerald-400">Loading quest brief...</div>;
  }

  // Block new submissions if the professor locked/closed the realm or the quest week hasn't opened yet
  if (!existingSub && questAccessState !== 'open') {
    return (
      <div className="flex flex-col gap-6 max-w-3xl mx-auto">
        <Link href="/student/quests" className="inline-flex items-center gap-1.5 text-xs text-emerald-400 hover:text-lime-300">
          <ArrowLeft className="w-4 h-4" /> Back to Quest Board
        </Link>
        <Card className="p-8 text-center flex flex-col items-center gap-4 border-2 border-rose-800/70 bg-[#140e0e]">
          {questAccessState === 'closed' ? (
            <XCircle className="w-12 h-12 text-rose-400" />
          ) : (
            <Lock className="w-12 h-12 text-amber-400" />
          )}
          <h2 className="text-xl font-bold text-white">
            {questAccessState === 'closed' ? 'This Quest Period Is Closed' : 'This Quest Is Currently Locked'}
          </h2>
          <p className="text-xs text-stone-300 max-w-md leading-6">
            {questAccessReason || 'Your professor has not opened this syllabus week or realm yet.'}
          </p>
          <Link
            href="/student/quests"
            className="inline-flex items-center gap-2 border border-amber-400 bg-amber-400 px-4 py-2 text-xs font-black uppercase text-amber-950 hover:bg-amber-300"
          >
            Return to Quest Board
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto">
      <div>
        <Link
          href={`/student/subjects/${subjectId.toLowerCase()}`}
          className="inline-flex items-center gap-1.5 text-xs text-emerald-400 hover:text-lime-300 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to {subjectId} Progress Map
        </Link>
      </div>

      <Card glow className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <Badge variant="emerald">{subjectId}</Badge>
              <Badge variant="neutral">Activity</Badge>
              
            </div>
            <h1 className="text-2xl font-bold text-white">{quest?.title}</h1>
            {quest?.topic_name && <p className="text-xs text-emerald-300 mt-1">{quest.topic_name}</p>}
            <p className="text-xs text-emerald-400/80 mt-1 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-amber-400" /> Max Score: {quest?.max_score || 100} pts
            </p>
          </div>
        </div>
        <div className="mt-6 pt-5 border-t border-emerald-900/60">
          <h3 className="text-sm font-bold text-emerald-200 mb-2">Quest Mission Brief</h3>
          <p className="text-xs sm:text-sm text-emerald-300/80 leading-relaxed">
            {quest?.description || 'Complete the activity as required.'}
          </p>
        </div>
      </Card>

      {isGraded ? (
        <Card className="p-6">
          <div className="flex flex-col gap-4">
            <div className="p-6 rounded-2xl bg-emerald-950/80 border border-emerald-400/50 text-center flex flex-col items-center gap-3">
              <CheckCircle className="w-10 h-10 text-lime-300" />
              <h3 className="text-lg font-bold text-white">Quest Graded & Approved!</h3>
              <div className="text-xs flex items-center gap-4">
                <span className="text-emerald-400">Score: <strong className="text-white">{existingSub?.score}%</strong></span>
              </div>
              {existingSub?.grade_notes && <p className="text-xs text-emerald-300/80 italic">Professor Feedback: “{existingSub.grade_notes}”</p>}
              <Link href={`/student/subjects/${subjectId.toLowerCase()}`}>
                <Button size="sm" variant="primary">Return to Progress Map</Button>
              </Link>
            </div>
            <div className="p-4 rounded-xl bg-[#051811] border border-emerald-900/80">
              <p className="text-xs text-emerald-400 mb-2">Submitted Solution Review · Read Only</p>
              <pre className="p-3 bg-[#030e0a] rounded-lg text-xs font-mono text-emerald-200 overflow-x-auto whitespace-pre-wrap max-h-72">{existingSub?.content}</pre>
            </div>
          </div>
        </Card>
      ) : isPending || submitted ? (
        <Card className="p-6">
          <div className="p-6 rounded-2xl bg-amber-950/40 border border-amber-500/40 text-center flex flex-col items-center gap-3">
            <CheckCircle className="w-10 h-10 text-amber-300" />
            <h3 className="text-lg font-bold text-white">Quest Submitted for Review!</h3>
            <p className="text-xs text-emerald-300/80 max-w-md">
              Your work has been recorded and will be reviewed by your professor.
            </p>
            <Link href={`/student/subjects/${subjectId.toLowerCase()}`}>
              <Button size="sm" variant="secondary">Back to Progress Map</Button>
            </Link>
          </div>
          <div className="mt-4 p-4 rounded-xl bg-[#051811] border border-amber-900/60">
            <p className="text-xs text-amber-300 mb-2">Submitted Answer · Read Only</p>
            <pre className="p-3 bg-[#030e0a] rounded-lg text-xs font-mono text-amber-100 overflow-x-auto whitespace-pre-wrap max-h-72">{existingSub?.content || answerText}</pre>
          </div>
        </Card>
      ) : (
        <>
          {isInteractive && (
            <>
{!!questions.length && (
                <Card className="p-6">
                  <CardHeader className="border-b-0 pb-0">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Lightbulb className="w-5 h-5 text-amber-300" /> Knowledge Check
                    </CardTitle>
                    <CardDescription>{isQuizQuest ? 'Answer all questions, check your answers, then submit your quiz.' : 'Answer every question correctly to unlock the coding challenge submission.'}</CardDescription>
                  </CardHeader>
                  <div className="mt-4 space-y-5">
                    {questions.map((question, index) => {
                      const selected = selectedAnswers[question.id];
                      const answered = selected !== undefined;
                      const correct = selected === question.correct_option_index;
                      return (
                        <div key={question.id} className="rounded-xl border border-emerald-900/70 bg-[#051811] p-4">
                          <p className="text-sm font-semibold text-white mb-3">{index + 1}. {question.question}</p>
                          <div className="grid gap-2">
                            {question.options.map((option, optionIndex) => {
                              const isSelected = selected === optionIndex;
                              const isCorrectOption = showQuizFeedback && optionIndex === question.correct_option_index;
                              const isWrongSelection = showQuizFeedback && isSelected && !correct;
                              return (
                                <button
                                  type="button"
                                  key={optionIndex}
                                  onClick={() => {
                                    setSelectedAnswers((current) => ({ ...current, [question.id]: optionIndex }));
                                    setShowQuizFeedback(false);
                                  }}
                                  className={`text-left rounded-lg border px-3 py-2.5 text-xs transition-colors ${
                                    isCorrectOption ? 'border-lime-400 bg-lime-950/40 text-lime-200' :
                                    isWrongSelection ? 'border-rose-500 bg-rose-950/30 text-rose-200' :
                                    isSelected ? 'border-emerald-400 bg-emerald-900/50 text-white' :
                                    'border-emerald-900 bg-[#030e0a] text-emerald-200 hover:border-emerald-500'
                                  }`}
                                >
                                  <span className="mr-2 text-emerald-500">{String.fromCharCode(65 + optionIndex)}.</span>{option}
                                </button>
                              );
                            })}
                          </div>
                          {showQuizFeedback && answered && (
                            <div className={`mt-3 flex gap-2 text-xs ${correct ? 'text-lime-300' : 'text-amber-300'}`}>
                              {correct ? <CheckCircle className="w-4 h-4 shrink-0" /> : <XCircle className="w-4 h-4 shrink-0" />}
                              <span>{question.explanation}</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-emerald-900/60 pt-4">
                    <p className="text-xs text-emerald-300">{quizCorrectCount}/{questions.length} correct · {allQuestionsAnswered ? 'All questions answered' : 'Questions remaining'}</p>
                    <div className="flex gap-2">
                      <Button type="button" size="sm" variant="secondary" onClick={resetQuiz}>
                        <RotateCcw className="w-3.5 h-3.5" /> Reset
                      </Button>
                      <Button type="button" size="sm" variant="primary" onClick={() => setShowQuizFeedback(true)} disabled={!allQuestionsAnswered}>
                        Check Answers
                      </Button>
                    </div>
                  </div>
                  {showQuizFeedback && !quizPassed && (
                    <p className="mt-3 text-xs text-amber-300">Review the explanations, change any incorrect answers, and check again.</p>
                  )}
                  {showQuizFeedback && quizPassed && (
                    <p className="mt-3 text-xs text-lime-300">{isQuizQuest ? 'Quiz answers checked. You can now submit your quiz.' : 'Knowledge check passed! The coding challenge is now available.'}</p>
                  )}
                  {showQuizFeedback && isQuizQuest && !quizPassed && (
                    <p className="mt-3 text-xs text-amber-300">Your answers have been checked. You can submit this quiz for your recorded score.</p>
                  )}
                </Card>
              )}

              {codeChallenge && (
                <Card className="p-6">
                  <CardHeader className="border-b-0 pb-0">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Code2 className="w-5 h-5 text-cyan-300" /> Coding Challenge
                    </CardTitle>
                    <CardDescription>Complete the code task and submit your work. Your professor will review it and assign your score.</CardDescription>
                  </CardHeader>
                  {(codeChallenge.task_context || codeChallenge.instructions || codeChallenge.requirements?.length || codeChallenge.example_input || codeChallenge.example_output) && (
                    <div className="mt-4 space-y-3">
                      {codeChallenge.task_context && (
                        <div className="rounded-xl border border-cyan-900/70 bg-cyan-950/20 p-4">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-200 mb-2">Scenario / Context</h3>
                          <p className="text-sm leading-relaxed text-emerald-100 whitespace-pre-wrap">{codeChallenge.task_context}</p>
                        </div>
                      )}
                      {codeChallenge.instructions && (
                        <div className="rounded-xl border border-emerald-900/70 bg-[#051811] p-4">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300 mb-2">Your Task</h3>
                          <p className="text-sm leading-relaxed text-emerald-100 whitespace-pre-wrap">{codeChallenge.instructions}</p>
                        </div>
                      )}
                      {!!codeChallenge.requirements?.length && (
                        <div className="rounded-xl border border-emerald-900/70 bg-[#051811] p-4">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300 mb-2">Requirements</h3>
                          <ul className="list-disc pl-5 space-y-1 text-sm text-emerald-100">
                            {codeChallenge.requirements.map((requirement, index) => <li key={index}>{requirement}</li>)}
                          </ul>
                        </div>
                      )}
                      {(codeChallenge.example_input || codeChallenge.example_output) && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {codeChallenge.example_input && <div className="rounded-xl border border-emerald-900/70 bg-[#051811] p-3"><h3 className="text-[11px] font-bold text-emerald-300 mb-2">Example Input</h3><pre className="text-xs font-mono text-emerald-100 whitespace-pre-wrap">{codeChallenge.example_input}</pre></div>}
                          {codeChallenge.example_output && <div className="rounded-xl border border-emerald-900/70 bg-[#051811] p-3"><h3 className="text-[11px] font-bold text-emerald-300 mb-2">Example Output</h3><pre className="text-xs font-mono text-emerald-100 whitespace-pre-wrap">{codeChallenge.example_output}</pre></div>}
                        </div>
                      )}
                    </div>
                  )}
                  {codeChallenge.solution_hint && (
                    <div className="mt-4">
                      <Button type="button" size="sm" variant="secondary" onClick={() => setShowHint((value) => !value)}>
                        <Lightbulb className="w-3.5 h-3.5" /> {showHint ? 'Hide Hint' : 'Show Hint'}
                      </Button>
                      {showHint && <p className="mt-2 rounded-lg border border-amber-900/70 bg-amber-950/30 p-3 text-xs text-amber-200">{codeChallenge.solution_hint}</p>}
                    </div>
                  )}
                  <textarea
                    rows={12}
                    value={answerText}
                    onChange={(e) => setAnswerText(e.target.value)}
                    spellCheck={false}
                    className="mt-4 w-full p-4 bg-[#030e0a] border border-emerald-900/80 rounded-xl text-xs font-mono text-emerald-100 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
                    placeholder="Write your solution here..."
                  />
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-emerald-300">
                      Ready for professor review
                    </span>
                    <Badge variant="neutral">Manual professor review</Badge>
                  </div>
                </Card>
              )}
            </>
          )}

          <Card className="p-6">
            <CardHeader className="border-b-0 pb-0">
              <CardTitle className="flex items-center gap-2 text-base">
                {isQuizQuest ? <CheckCircle className="w-5 h-5 text-emerald-400" /> : <FileCode className="w-5 h-5 text-emerald-400" />}
                {isQuizQuest ? 'Submit Quiz' : 'Submit Activity'}
              </CardTitle>
              <CardDescription>
                {isQuizQuest ? 'Your selected answers and quiz score will be sent to your professor.' : 'Your code will be sent to your professor for manual review and scoring.'}
              </CardDescription>
            </CardHeader>
            {submitError && <p role="alert" className="mt-3 text-xs text-amber-300">{submitError}</p>}
            <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
              {isQuizQuest ? (
                <div className="rounded-xl border border-emerald-900/70 bg-[#051811] p-3 text-xs text-emerald-200">
                  <div className="flex items-center justify-between gap-2">
                    <span>Quiz answers</span>
                    <span className={quizReadyToSubmit ? 'text-lime-300' : 'text-amber-300'}>
                      {quizReadyToSubmit ? `${quizCorrectCount}/${questions.length} correct · Checked` : 'Not checked'}
                    </span>
                  </div>
                </div>
              ) : isInteractive ? null : (
                <textarea
                  rows={10}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  required
                  className="w-full p-4 bg-[#051811] border border-emerald-900/80 rounded-xl text-xs font-mono text-emerald-100 focus:outline-none focus:border-emerald-400"
                />
              )}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 border-t border-emerald-900/60">
                <Button type="submit" isLoading={submitting} variant="fairy" disabled={isQuizQuest ? !quizReadyToSubmit : false}>
                  {isQuizQuest ? 'Submit Quiz' : 'Submit Activity'} <Send className="w-4 h-4" />
                </Button>
              </div>
            </form>
          </Card>
        </>
      )}
    </div>
  );
}
