'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Brain,
  Sparkles,
  Target,
  Calendar,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  BookOpen,
} from 'lucide-react';
import {
  StudentLearningNeedsReport,
  getTierLabel,
  MASTERY_RULES,
} from '@/lib/ai/mastery-engine';
import { TERM_PERIOD_LABELS } from '@/lib/ai/syllabus';

interface AdvisorResponse {
  mode: 'hybrid-llm' | 'deterministic-engine';
  provider: string;
  headline: string;
  diagnosis: string;
  studyPlan: Array<{
    topicId: string;
    subjectCode: string;
    title: string;
    cloCode: string;
    competencies: string[];
    recommendedLevel: string;
    action: string;
    ruleBasis: string;
  }>;
  masteryRuleNote: string;
}

interface AILearningNeedsPanelProps {
  report: StudentLearningNeedsReport | null;
  loading?: boolean;
}

export function AILearningNeedsPanel({ report, loading = false }: AILearningNeedsPanelProps) {
  const [advisor, setAdvisor] = useState<AdvisorResponse | null>(null);
  const [askingAi, setAskingAi] = useState(false);
  const [aiError, setAiError] = useState('');

  const handleRequestAiAdvice = async () => {
    if (!report || askingAi) return;
    setAskingAi(true);
    setAiError('');
    try {
      const res = await fetch('/api/ai/learning-needs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ report }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Unable to reach AI Learning Needs Advisor.');
      }
      setAdvisor(data as AdvisorResponse);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate AI diagnosis right now.');
    } finally {
      setAskingAi(false);
    }
  };

  if (loading || !report) {
    return (
      <section className="border-2 border-emerald-800 bg-[#081a13] p-5">
        <div className="flex items-center gap-2 text-emerald-300 text-xs">
          <Loader2 className="w-4 h-4 animate-spin" />
          Analyzing Program Competencies, Syllabus Schedule, and Mastery Rules...
        </div>
      </section>
    );
  }

  const termMeta = TERM_PERIOD_LABELS[report.syllabusWindow.activeTerm];

  return (
    <section
      className="flex flex-col gap-5 border-2 border-amber-500/70 bg-gradient-to-br from-[#0e241b] via-[#091913] to-[#121622] p-5 shadow-xl"
      style={{ boxShadow: 'inset 0 0 0 1px rgba(251,191,36,0.2), 0 6px 20px rgba(0,0,0,0.45)' }}
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-emerald-800/70 pb-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 border border-amber-400/60 bg-amber-950/70 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-amber-300">
              <Brain className="w-3.5 h-3.5" /> AI Competency &amp; Mastery Engine
            </span>
            <span className="inline-flex items-center gap-1.5 border border-sky-500/50 bg-sky-950/60 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-200">
              <Calendar className="w-3 h-3" /> {termMeta.label} · Week {report.syllabusWindow.activeWeek}
            </span>
            <span className="inline-flex items-center gap-1.5 border border-emerald-500/50 bg-emerald-950/60 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
              <ShieldCheck className="w-3 h-3" /> Overall Mastery: {report.overallMasteryScore}%
            </span>
          </div>
          <h2
            className="text-sm sm:text-base font-bold uppercase tracking-wide text-amber-200 mt-1"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            Your Syllabus-Aligned Learning Needs
          </h2>
          <p className="text-xs leading-5 text-emerald-100/80 max-w-3xl">
            {report.aiSummary}
          </p>
        </div>

        <button
          type="button"
          onClick={handleRequestAiAdvice}
          disabled={askingAi}
          className="inline-flex shrink-0 items-center justify-center gap-2 border-2 border-amber-400 bg-amber-400 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 disabled:opacity-60 transition"
        >
          {askingAi ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {askingAi ? 'Analyzing...' : advisor ? 'Refresh AI Diagnosis' : 'Get AI Study Plan'}
        </button>
      </div>

      {/* Hybrid AI Diagnosis Box (shown on demand) */}
      {aiError && (
        <div className="border border-rose-500/60 bg-rose-950/40 px-4 py-3 text-xs text-rose-200">
          {aiError}
        </div>
      )}

      {advisor && (
        <div className="border border-amber-400/50 bg-[#14201b] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-black uppercase tracking-wider text-amber-300">
              {advisor.headline}
            </span>
            <span className="text-[10px] font-semibold px-2 py-0.5 border border-emerald-600/60 bg-emerald-950/70 text-emerald-200">
              {advisor.provider}
            </span>
          </div>
          <p className="text-xs leading-6 text-emerald-50/90">{advisor.diagnosis}</p>
          {advisor.studyPlan.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
              {advisor.studyPlan.map((step, idx) => (
                <div key={step.topicId} className="border border-emerald-800/80 bg-[#0b1913] p-3 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black uppercase text-amber-300">
                      Step {idx + 1} · {step.subjectCode}
                    </span>
                    <span className="text-[9px] font-bold text-sky-300">{step.cloCode}</span>
                  </div>
                  <p className="text-xs font-bold text-emerald-50">{step.title}</p>
                  <p className="text-[11px] leading-5 text-emerald-100/75">{step.action}</p>
                  <p className="text-[10px] text-amber-200/70 mt-auto pt-1 border-t border-emerald-900/70">
                    Rule: {step.ruleBasis}
                  </p>
                </div>
              ))}
            </div>
          )}
          <p className="text-[10px] text-emerald-300/70">{advisor.masteryRuleNote}</p>
        </div>
      )}

      {/* Program Competency Mastery Bars (PO1 - PO5) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[11px] font-black uppercase tracking-widest text-emerald-300 flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5" /> Program Competency Mastery (PLMun CITCS · BSCS/BSIT)
          </h3>
          <span className="text-[10px] text-emerald-200/60">Target Mastery: {MASTERY_RULES.COMPETENCY_TARGET_THRESHOLD}%+</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {report.competencySummaries.map((comp) => {
            const barColor =
              comp.status === 'mastered'
                ? 'bg-emerald-400'
                : comp.status === 'on_track'
                  ? 'bg-sky-400'
                  : comp.status === 'needs_focus'
                    ? 'bg-amber-400'
                    : 'bg-rose-400';
            const badgeText =
              comp.status === 'mastered'
                ? 'Mastered'
                : comp.status === 'on_track'
                  ? 'On Track'
                  : comp.status === 'needs_focus'
                    ? 'Needs Focus'
                    : 'Critical Gap';
            return (
              <div
                key={comp.competency.id}
                className="border border-emerald-800/80 bg-[#0b1b14] p-3 flex flex-col gap-1.5"
                title={comp.competency.description}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-black tracking-wider text-amber-300">
                    {comp.competency.code}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-100">{comp.masteryScore}%</span>
                </div>
                <p className="text-[11px] font-semibold text-emerald-50 line-clamp-2 min-h-[2rem]">
                  {comp.competency.title}
                </p>
                <div className="w-full h-1.5 bg-emerald-950 overflow-hidden">
                  <div className={`h-full ${barColor}`} style={{ width: `${comp.masteryScore}%` }} />
                </div>
                <span className="text-[9px] uppercase tracking-wider text-emerald-200/65">
                  {badgeText} · {comp.masteredTopicCount}/{comp.topicCount} mastered
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Priority Time-Aligned Learning Needs */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[11px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5" /> Priority Learning Needs for {termMeta.label} (Week {report.syllabusWindow.activeWeek})
          </h3>
          <span className="text-[10px] text-emerald-100/60">
            Mastery Rules: Easy ≥60% → Intermediate ≥75% → Advanced ≥90%
          </span>
        </div>

        {report.priorityLearningNeeds.length === 0 ? (
          <div className="border border-emerald-700/70 bg-emerald-950/30 p-4 flex items-center gap-3 text-xs text-emerald-200">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            All current-period syllabus competencies have reached target mastery! You may challenge Advanced realms or review upcoming topics.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {report.priorityLearningNeeds.slice(0, 3).map((need) => {
              const scenarioId = `${need.topicId}__${need.recommendedTier}`;
              return (
                <div
                  key={need.topicId}
                  className="border border-emerald-700/80 bg-[#0c1f17] p-4 flex flex-col gap-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                      {need.subjectCode} · {need.alignment.cloCode}
                    </span>
                    <span
                      className={`text-[9px] font-black uppercase px-2 py-0.5 border ${
                        need.timeStatus === 'current'
                          ? 'border-sky-400/60 bg-sky-950/70 text-sky-200'
                          : 'border-rose-400/60 bg-rose-950/70 text-rose-200'
                      }`}
                    >
                      {need.timeStatus === 'current'
                        ? `Current · W${need.alignment.weekStart}–W${need.alignment.weekEnd}`
                        : `Remediation · W${need.alignment.weekStart}–W${need.alignment.weekEnd}`}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-emerald-50">{need.topicName}</h4>
                    <p className="text-[11px] text-emerald-200/65 mt-0.5 line-clamp-2">
                      {need.alignment.cloStatement}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {need.competencies.map((c) => (
                      <span
                        key={c.id}
                        className="text-[9px] font-bold px-1.5 py-0.5 border border-emerald-700/80 bg-emerald-950/80 text-emerald-200"
                      >
                        {c.code}
                      </span>
                    ))}
                    <span className="text-[9px] font-bold px-1.5 py-0.5 border border-amber-600/70 bg-amber-950/60 text-amber-200">
                      Mastery: {need.masteryScore}%
                    </span>
                  </div>

                  <div className="text-[10px] leading-4 text-amber-200/85 bg-[#12261d] border border-emerald-800/70 p-2">
                    <span className="font-bold text-amber-300">Assigned Level:</span>{' '}
                    {getTierLabel(need.recommendedTier)}
                    {need.nextUnlockRule && (
                      <span className="block text-emerald-200/70 mt-1">{need.nextUnlockRule}</span>
                    )}
                  </div>

                  <div className="mt-auto pt-1 flex items-center justify-between gap-2">
                    <Link
                      href={`/student/realm?subject=${need.subjectCode}&scenario=${encodeURIComponent(scenarioId)}`}
                      className="inline-flex items-center gap-1.5 border border-amber-400 bg-amber-400 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300"
                    >
                      Play Aligned Realm <ArrowRight className="w-3 h-3" />
                    </Link>
                    <Link
                      href="/student/quests"
                      className="text-[10px] font-bold text-sky-300 hover:text-sky-200 underline underline-offset-2"
                    >
                      Assessments
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer note if overdue topics exist */}
      {report.overdueTopics.some((t) => t.masteryScore < t.alignment.targetMasteryScore) && (
        <div className="flex items-start gap-2 text-[11px] text-amber-200/80 border-t border-emerald-800/60 pt-3">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            Some earlier-week syllabus topics are still below {MASTERY_RULES.COMPETENCY_TARGET_THRESHOLD}% mastery and have been flagged for remediation alongside your current-week games and assessments.
          </span>
        </div>
      )}
    </section>
  );
}
