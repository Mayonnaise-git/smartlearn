'use client';

import React, { useEffect, useState } from 'react';
import {
  Brain,
  Calendar,
  CheckCircle2,
  Save,
  ShieldCheck,
  Target,
  BookOpen,
  Loader2,
  Lock,
  Unlock,
  Clock,
  XCircle,
  Sparkles,
  Scale,
  Hourglass,
  Hammer,
  Star,
  ScrollText,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  ExternalLink,
} from 'lucide-react';
import { useProfile } from '@/hooks/useProfile';
import {
  DAY_OF_WEEK_LABELS,
  STUDY_MATERIAL_TYPE_META,
  STUDY_TERM_META,
  StudyMaterialType,
  StudyScrollMaterial,
  StudyScrollScheduleConfig,
  StudyTermPeriod,
  aiPublishWeekPack,
  aiSyncActiveWeekScrolls,
  buildAiDraftForTopic,
  createStudyScrollMaterial,
  deleteStudyScrollMaterial,
  formatScheduledReleaseLabel,
  formatTime12h,
  getAllWeeklyBlueprints,
  getDefaultStudyScrollSchedule,
  inferStudyTermFromWeek,
  loadStudyScrollMaterials,
  loadStudyScrollSchedule,
  resolveScrollWeek,
  saveStudyScrollSchedule,
  updateStudyScrollStatus,
} from '@/lib/study-scrolls';
import { CANONICAL_TOPICS, PILOT_SUBJECTS } from '@/lib/constants';
import {
  ActiveSyllabusWindow,
  ProgramCompetency,
  RealmAccessMode,
  RealmTimerMode,
  SyllabusTermPeriod,
  SyllabusTopicAlignment,
  TERM_PERIOD_LABELS,
  evaluateRealmAccess,
  inferTermFromWeek,
} from '@/lib/ai/syllabus';
import { MASTERY_RULES } from '@/lib/ai/mastery-engine';
import {
  loadSyllabusConfig,
  saveActiveSyllabusWindow,
  updateSyllabusTopicAlignment,
} from '@/lib/ai/syllabus-service';
import {
  Cp1TopicId,
  DEFAULT_ENTRANCE_PASS_MODES,
  EntrancePassResult,
  REALM_PROFESSORS,
  getEntrancePassAccessModes,
  loadAllEntrancePassResults,
  resetStudentEntrancePass,
  saveEntrancePassAccessModeForTopic,
} from '@/lib/game-engine/entrance-pass-bank';

const PROFESSOR_BADGE_STYLES: Record<
  Cp1TopicId,
  {
    border: string;
    leftBar: string;
    pill: string;
    iconBg: string;
    glow: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  cp1_variables: {
    border: 'border-purple-400/80',
    leftBar: 'border-l-4 border-l-purple-400',
    pill: 'border-purple-400/70 bg-purple-950/80 text-purple-200',
    iconBg: 'bg-purple-500 text-purple-950',
    glow: 'shadow-[0_0_14px_rgba(168,85,247,0.4)]',
    icon: Sparkles,
  },
  cp1_conditionals: {
    border: 'border-rose-400/80',
    leftBar: 'border-l-4 border-l-rose-400',
    pill: 'border-rose-400/70 bg-rose-950/80 text-rose-200',
    iconBg: 'bg-rose-500 text-rose-950',
    glow: 'shadow-[0_0_14px_rgba(244,63,94,0.4)]',
    icon: Scale,
  },
  cp1_loops: {
    border: 'border-sky-400/80',
    leftBar: 'border-l-4 border-l-sky-400',
    pill: 'border-sky-400/70 bg-sky-950/80 text-sky-200',
    iconBg: 'bg-sky-400 text-sky-950',
    glow: 'shadow-[0_0_14px_rgba(56,189,248,0.4)]',
    icon: Hourglass,
  },
  cp1_functions: {
    border: 'border-amber-400/80',
    leftBar: 'border-l-4 border-l-amber-400',
    pill: 'border-amber-400/70 bg-amber-950/80 text-amber-200',
    iconBg: 'bg-amber-400 text-amber-950',
    glow: 'shadow-[0_0_14px_rgba(251,191,36,0.4)]',
    icon: Hammer,
  },
  cp1_arrays: {
    border: 'border-indigo-400/80',
    leftBar: 'border-l-4 border-l-indigo-400',
    pill: 'border-indigo-400/70 bg-indigo-950/80 text-indigo-200',
    iconBg: 'bg-indigo-400 text-indigo-950',
    glow: 'shadow-[0_0_14px_rgba(129,140,248,0.4)]',
    icon: Star,
  },
};

export function SyllabusManager() {
  const { profile } = useProfile();
  const [windowConfig, setWindowConfig] = useState<ActiveSyllabusWindow>({
    activeTerm: 'prelim',
    activeWeek: 4,
    academicYear: '2026-2027',
  });
  const [competencies, setCompetencies] = useState<ProgramCompetency[]>([]);
  const [alignments, setAlignments] = useState<SyllabusTopicAlignment[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<'CP1' | 'DS' | 'DBM'>('CP1');
  const [dataSource, setDataSource] = useState<'supabase' | 'canonical-default'>('canonical-default');
  const [loading, setLoading] = useState(true);
  const [savingWindow, setSavingWindow] = useState(false);
  const [savingTopicId, setSavingTopicId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [entranceModes, setEntranceModes] = useState<Record<Cp1TopicId, RealmAccessMode>>(
    DEFAULT_ENTRANCE_PASS_MODES
  );
  const [savingEntranceTopicId, setSavingEntranceTopicId] = useState<Cp1TopicId | null>(null);
  const [entranceResults, setEntranceResults] = useState<EntrancePassResult[]>([]);
  const [showEntrancePassPanel, setShowEntrancePassPanel] = useState(false);
  const [entranceRealmFilter, setEntranceRealmFilter] = useState<'all' | Cp1TopicId>('all');

  // Study Scroll (AI Week-by-Week Auto-Release + Optional Custom Modules)
  const [showStudyScrollPanel, setShowStudyScrollPanel] = useState(false);
  const [scrollRealmFilter, setScrollRealmFilter] = useState<'all' | Cp1TopicId>('all');
  const [scrollTermFilter, setScrollTermFilter] = useState<'all' | StudyTermPeriod>('all');
  const [showCustomScrollForm, setShowCustomScrollForm] = useState(false);
  const [scrollSchedule, setScrollSchedule] = useState<StudyScrollScheduleConfig>(() =>
    getDefaultStudyScrollSchedule(4)
  );
  const [studyMaterials, setStudyMaterials] = useState<StudyScrollMaterial[]>([]);
  const [savingScroll, setSavingScroll] = useState(false);
  const [scrollTopicId, setScrollTopicId] = useState<Cp1TopicId>('cp1_variables');
  const [scrollReleaseWeek, setScrollReleaseWeek] = useState<number>(4);
  const [scrollType, setScrollType] = useState<StudyMaterialType>('notes');
  const [scrollTitle, setScrollTitle] = useState('');
  const [scrollContent, setScrollContent] = useState('');
  const [scrollCode, setScrollCode] = useState('');
  const [scrollAttachmentUrl, setScrollAttachmentUrl] = useState('');
  const [scrollAttachmentLabel, setScrollAttachmentLabel] = useState('');
  const [scrollPublishNow, setScrollPublishNow] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const [loaded, epModes, epResults, scrolls] = await Promise.all([
        loadSyllabusConfig(),
        getEntrancePassAccessModes(),
        loadAllEntrancePassResults(),
        loadStudyScrollMaterials(),
      ]);
      if (!active) return;
      setWindowConfig(loaded.window);
      setScrollReleaseWeek(loaded.window.activeWeek);
      setScrollSchedule(loadStudyScrollSchedule(loaded.window.activeWeek));
      setCompetencies(loaded.competencies);
      setAlignments(loaded.alignments);
      setDataSource(loaded.source);
      setEntranceModes(epModes);
      setEntranceResults(epResults);
      setStudyMaterials(scrolls);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleScheduleChange = (patch: Partial<StudyScrollScheduleConfig>) => {
    setScrollSchedule((prev) => {
      const next = { ...prev, ...patch };
      saveStudyScrollSchedule(next);
      return next;
    });
  };

  const handleCreateStudyScroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scrollTitle.trim()) return;
    setSavingScroll(true);
    const isFutureAdvance = scrollPublishNow && scrollReleaseWeek > windowConfig.activeWeek;
    const created = await createStudyScrollMaterial({
      subjectCode: 'CP1',
      topicId: scrollTopicId,
      title: scrollTitle,
      materialType: scrollType,
      content: scrollContent,
      codeSnippet: scrollCode,
      attachmentUrl: scrollAttachmentUrl,
      attachmentLabel: scrollAttachmentLabel,
      isPublished: scrollPublishNow,
      releaseWeek: scrollReleaseWeek,
      isAdvanceStudy: isFutureAdvance,
      isHeld: !scrollPublishNow && scrollReleaseWeek <= windowConfig.activeWeek,
      authorId: profile?.id,
      authorName: profile?.display_name || profile?.email?.split('@')[0] || 'Professor',
    });
    setStudyMaterials((prev) => [created, ...prev]);
    setScrollTitle('');
    setScrollContent('');
    setScrollCode('');
    setScrollAttachmentUrl('');
    setScrollAttachmentLabel('');
    setShowCustomScrollForm(false);
    setStatusMessage(
      `Posted "${created.title}" to Week ${scrollReleaseWeek}${
        isFutureAdvance ? ' (Advance Study)' : scrollPublishNow ? ' (Published)' : ' (Saved as Draft)'
      }.`
    );
    setSavingScroll(false);
  };

  const handleToggleScrollPublished = async (item: StudyScrollMaterial) => {
    const next = !item.isPublished;
    const week = resolveScrollWeek(item);
    const isAdvance = next && week > windowConfig.activeWeek;
    const isHeld = !next && week <= windowConfig.activeWeek;
    await updateStudyScrollStatus(item.id, {
      isPublished: next,
      isAdvanceStudy: isAdvance,
      isHeld,
    });
    setStudyMaterials((prev) =>
      prev.map((m) =>
        m.id === item.id
          ? { ...m, isPublished: next, isAdvanceStudy: isAdvance, isHeld }
          : m
      )
    );
    setStatusMessage(
      next
        ? `"${item.title}" is now ${isAdvance ? 'Released Early (Advance Study)' : 'Published to Students'}.`
        : `"${item.title}" is now Held / Hidden from students.`
    );
  };

  const handleDeleteStudyScroll = async (item: StudyScrollMaterial) => {
    await deleteStudyScrollMaterial(item.id);
    setStudyMaterials((prev) => prev.filter((m) => m.id !== item.id));
    setStatusMessage(`Deleted "${item.title}" from Study Scroll.`);
  };

  const getTopicClassContext = (tid: Cp1TopicId) => {
    const topicResults = entranceResults.filter((r) => r.topicId === tid);
    const lowCount = topicResults.filter((r) => r.capabilityBand === 'low').length;
    const avgPct =
      topicResults.length > 0
        ? Math.round(topicResults.reduce((sum, r) => sum + r.percentage, 0) / topicResults.length)
        : null;
    return {
      lowCapabilityCount: lowCount,
      totalAttempts: topicResults.length,
      avgPercentage: avgPct,
      activeWeek: windowConfig.activeWeek,
    };
  };

  const handleAiAutoFillScroll = () => {
    const draft = buildAiDraftForTopic(scrollTopicId, getTopicClassContext(scrollTopicId));
    setScrollType(draft.materialType);
    setScrollTitle(draft.title);
    setScrollContent(draft.content);
    setScrollCode(draft.codeSnippet || '');
    setScrollAttachmentUrl(draft.attachmentUrl || '');
    setScrollAttachmentLabel(draft.attachmentLabel || '');
    setScrollReleaseWeek(draft.releaseWeek);
    setScrollPublishNow(draft.releaseWeek <= windowConfig.activeWeek);
    const topic = CANONICAL_TOPICS.find((t) => t.id === scrollTopicId);
    setStatusMessage(
      `AI drafted Week ${draft.releaseWeek} Study Scroll for ${topic?.realm_title || scrollTopicId} — review or click Post Scroll!`
    );
  };

  const handleAiSyncUpToActiveWeek = async () => {
    setSavingScroll(true);
    const { created, releasedIds, updatedMaterials } = await aiSyncActiveWeekScrolls({
      activeWeek: windowConfig.activeWeek,
      existingMaterials: studyMaterials,
      topicIdFilter: scrollRealmFilter === 'all' ? undefined : scrollRealmFilter,
      getClassContext: (tid) => getTopicClassContext(tid as Cp1TopicId),
      authorId: profile?.id,
      authorName: profile?.display_name || profile?.email?.split('@')[0] || 'Professor',
    });
    setStudyMaterials(updatedMaterials);
    const totalReleased = created.length + releasedIds.length;
    if (totalReleased > 0) {
      setStatusMessage(
        `AI Auto-Pilot published ${totalReleased} due weekly scroll(s) up to Active Week ${windowConfig.activeWeek}. Future Realms & weeks remain safely hidden until their ${DAY_OF_WEEK_LABELS[scrollSchedule.releaseDayOfWeek]} ${formatTime12h(scrollSchedule.releaseTime)} release.`
      );
    } else {
      setStatusMessage(
        `All weekly Study Scrolls up to Active Week ${windowConfig.activeWeek} are already published & synced! Future weeks remain hidden to prevent student overwhelm.`
      );
    }
    setSavingScroll(false);
  };

  const handleAiPublishWeekPack = async (
    week: number,
    topicId: Cp1TopicId,
    asAdvanceStudy = false
  ) => {
    setSavingScroll(true);
    const { created, updatedIds, updatedMaterials } = await aiPublishWeekPack({
      week,
      topicId,
      existingMaterials: studyMaterials,
      activeWeek: windowConfig.activeWeek,
      asAdvanceStudy,
      classContext: getTopicClassContext(topicId),
      authorId: profile?.id,
      authorName: profile?.display_name || profile?.email?.split('@')[0] || 'Professor',
    });
    setStudyMaterials(updatedMaterials);
    const total = created.length + updatedIds.length;
    setStatusMessage(
      asAdvanceStudy && week > windowConfig.activeWeek
        ? `Released Week ${week} 3-part pack (${total} materials: Lecture Notes, Video Guide & Lab Handout) early as Advance Study.`
        : `Published Week ${week} 3-part pack (${total} materials: Lecture Notes, Video Guide & Lab Handout) to students.`
    );
    setSavingScroll(false);
  };

  const handleEntranceModeChange = async (topicId: Cp1TopicId, mode: RealmAccessMode) => {
    setSavingEntranceTopicId(topicId);
    setEntranceModes((prev) => ({ ...prev, [topicId]: mode }));
    const updated = await saveEntrancePassAccessModeForTopic(topicId, mode);
    setEntranceModes(updated);
    const profName = REALM_PROFESSORS[topicId]?.name || topicId;
    setStatusMessage(`${profName}'s Entrance Pass set to ${mode.toUpperCase()}.`);
    setSavingEntranceTopicId(null);
  };

  const handleAllowEntranceRetake = async (
    studentId: string,
    topicId: string,
    studentName: string,
    realmTitle: string
  ) => {
    await resetStudentEntrancePass(studentId, topicId);
    setEntranceResults((prev) =>
      prev.filter((r) => !(r.studentId === studentId && r.topicId === topicId))
    );
    setStatusMessage(`${realmTitle} Entrance Pass reset for ${studentName} — they can now retake it.`);
  };

  const handleExportEntranceCsv = () => {
    if (entranceResults.length === 0) return;
    const headers = [
      'Student Name',
      'Realm',
      'CLO',
      'Score',
      'Total',
      'Percentage',
      'Capability Band',
      'Unlocked Tiers',
      'Tab Switches',
      'AI Summary',
      'Completed At',
    ];
    const rows = entranceResults.map((r) => [
      `"${(r.studentName || '').replace(/"/g, '""')}"`,
      `"${(r.realmTitle || r.topicId).replace(/"/g, '""')}"`,
      r.cloCode || 'CP1',
      r.score,
      r.total,
      `${r.percentage}%`,
      r.capabilityBand.toUpperCase(),
      `"${(r.unlockedTiers || []).join(', ')}"`,
      r.tabSwitches ?? 0,
      `"${(r.aiSummary || '').replace(/"/g, '""')}"`,
      r.completedAt,
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smartlearn-cp1-entrance-pass-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveWindow = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingWindow(true);
    setStatusMessage('');
    const result = await saveActiveSyllabusWindow(windowConfig);
    let extraNote = '';
    if (scrollSchedule.autoReleaseEnabled) {
      const { created, releasedIds, updatedMaterials } = await aiSyncActiveWeekScrolls({
        activeWeek: windowConfig.activeWeek,
        existingMaterials: studyMaterials,
        getClassContext: (tid) => getTopicClassContext(tid as Cp1TopicId),
        authorId: profile?.id,
        authorName: profile?.display_name || profile?.email?.split('@')[0] || 'Professor',
      });
      setStudyMaterials(updatedMaterials);
      const count = created.length + releasedIds.length;
      if (count > 0) {
        extraNote = ` AI Auto-Pilot also published ${count} due weekly Study Scroll(s) for Week ${windowConfig.activeWeek}.`;
      }
    }
    setStatusMessage(`${result.message}${extraNote}`);
    if (result.persistedTo === 'supabase') setDataSource('supabase');
    setSavingWindow(false);
  };

  const handleTopicChange = (
    topicId: string,
    patch: Partial<SyllabusTopicAlignment>
  ) => {
    setAlignments((prev) =>
      prev.map((item) => (item.topicId === topicId ? { ...item, ...patch } : item))
    );
  };

  const handleSaveTopic = async (alignment: SyllabusTopicAlignment) => {
    setSavingTopicId(alignment.topicId);
    setStatusMessage('');
    const res = await updateSyllabusTopicAlignment(alignment);
    setStatusMessage(res.message);
    setSavingTopicId(null);
  };

  const handleQuickAccessChange = async (
    alignment: SyllabusTopicAlignment,
    nextMode: RealmAccessMode
  ) => {
    const updated: SyllabusTopicAlignment = { ...alignment, accessMode: nextMode };
    handleTopicChange(alignment.topicId, { accessMode: nextMode });
    await handleSaveTopic(updated);
  };

  const subjectAlignments = alignments.filter((a) => a.subjectCode === selectedSubject);

  return (
    <div className="mx-auto max-w-6xl space-y-6 text-emerald-50">
      {/* Header */}
      <section className="border-2 border-amber-500/70 bg-gradient-to-br from-[#12261d] via-[#0b1a13] to-[#131a26] p-6 shadow-xl">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className="inline-flex items-center gap-1.5 border border-amber-400/60 bg-amber-950/70 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-amber-300">
            <Brain className="w-3.5 h-3.5" /> AI Competency &amp; Syllabus Alignment
          </span>
          <span className="border border-emerald-700 bg-emerald-950/70 px-2.5 py-1 text-[10px] font-bold uppercase text-emerald-200">
            Source: {dataSource === 'supabase' ? 'Supabase Live' : 'Canonical PLMun CITCS Seed'}
          </span>
        </div>
        <h1 className="text-xl sm:text-2xl font-black text-amber-100">
          Program Competencies, Syllabus Schedule &amp; Mastery Rules
        </h1>
        <p className="mt-2 text-xs leading-6 text-emerald-100/75 max-w-3xl">
          Configure the active academic term and week so SmartLearn&apos;s AI automatically aligns student learning needs, Adventure Mode games, and academic assessments to the current syllabus period.
        </p>
      </section>

      {statusMessage && (
        <div
          role="status"
          className="flex items-center gap-2 border border-emerald-500/70 bg-emerald-950/60 px-4 py-3 text-xs text-emerald-200"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Active Syllabus Time Window Control */}
      <form
        onSubmit={handleSaveWindow}
        className="border-2 border-sky-700/70 bg-[#081924] p-5 space-y-4"
      >
        <div className="flex items-center gap-2 text-sky-300">
          <Calendar className="w-4 h-4" />
          <h2 className="text-xs font-black uppercase tracking-widest">
            Active Syllabus Time Window (Controls Time-Aligned Learning Needs)
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold text-sky-200">Academic Term Period</label>
            <select
              value={windowConfig.activeTerm}
              onChange={(e) => {
                const term = e.target.value as SyllabusTermPeriod;
                const defaultWeek = term === 'prelim' ? 4 : term === 'midterm' ? 9 : 15;
                setWindowConfig((prev) => ({ ...prev, activeTerm: term, activeWeek: defaultWeek }));
              }}
              className="px-3 py-2.5 bg-[#05111a] border border-sky-800 text-xs text-sky-100"
            >
              <option value="prelim">Prelim Period (Weeks 1–6)</option>
              <option value="midterm">Midterm Period (Weeks 7–12)</option>
              <option value="finals">Finals Period (Weeks 13–18)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold text-sky-200">Current Syllabus Week (1–18)</label>
            <input
              type="number"
              min={1}
              max={18}
              value={windowConfig.activeWeek}
              onChange={(e) => {
                const week = Math.max(1, Math.min(18, Number(e.target.value) || 1));
                setWindowConfig((prev) => ({
                  ...prev,
                  activeWeek: week,
                  activeTerm: inferTermFromWeek(week),
                }));
              }}
              className="px-3 py-2.5 bg-[#05111a] border border-sky-800 text-xs text-sky-100"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold text-sky-200">Academic Year</label>
            <input
              type="text"
              value={windowConfig.academicYear || '2026-2027'}
              onChange={(e) =>
                setWindowConfig((prev) => ({ ...prev, academicYear: e.target.value }))
              }
              className="px-3 py-2.5 bg-[#05111a] border border-sky-800 text-xs text-sky-100"
            />
          </div>

          <button
            type="submit"
            disabled={savingWindow}
            className="inline-flex items-center justify-center gap-2 border-2 border-amber-400 bg-amber-400 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 disabled:opacity-60"
          >
            {savingWindow ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {savingWindow ? 'Saving...' : 'Apply Schedule'}
          </button>
        </div>

        <p className="text-[11px] text-sky-200/70">
          Currently active: <strong>{TERM_PERIOD_LABELS[windowConfig.activeTerm].label} · Week {windowConfig.activeWeek}</strong>.
          Students will immediately see topics scheduled in this window prioritized across their Dashboard, Adventure Mode, Progress Map, and Quest Board.
        </p>
      </form>

      {/* Mastery Rules Reference Card */}
      <section className="border border-emerald-800 bg-[#0b1d15] p-5 space-y-3">
        <div className="flex items-center gap-2 text-emerald-300">
          <ShieldCheck className="w-4 h-4" />
          <h2 className="text-xs font-black uppercase tracking-widest">
            Deterministic Mastery Progression Rules (Level of Learning)
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div className="border border-emerald-900 bg-[#07150f] p-3">
            <span className="text-[10px] font-black uppercase text-amber-300">Level 1 · Foundational</span>
            <p className="mt-1 text-emerald-100/80">Always unlocked (Easy · 5 encounters). Starting level for unassessed or &lt;{MASTERY_RULES.UNLOCK_INTERMEDIATE_SCORE}% topics.</p>
          </div>
          <div className="border border-emerald-900 bg-[#07150f] p-3">
            <span className="text-[10px] font-black uppercase text-sky-300">Level 2 · Intermediate</span>
            <p className="mt-1 text-emerald-100/80">Unlocks when Foundational reaches <strong>≥{MASTERY_RULES.UNLOCK_INTERMEDIATE_SCORE}% (1★)</strong> or aligned assessment ≥{MASTERY_RULES.UNLOCK_INTERMEDIATE_SCORE}% (8 encounters).</p>
          </div>
          <div className="border border-emerald-900 bg-[#07150f] p-3">
            <span className="text-[10px] font-black uppercase text-violet-300">Level 3 · Advanced</span>
            <p className="mt-1 text-emerald-100/80">Unlocks when Intermediate reaches <strong>≥{MASTERY_RULES.UNLOCK_ADVANCED_SCORE}% (2★)</strong> (10 encounters).</p>
          </div>
          <div className="border border-emerald-900 bg-[#07150f] p-3">
            <span className="text-[10px] font-black uppercase text-emerald-300">Competency Mastered</span>
            <p className="mt-1 text-emerald-100/80">Achieved at <strong>≥{MASTERY_RULES.ADVANCED_FLAWLESS_THRESHOLD}% (3★)</strong> on Advanced or ≥{MASTERY_RULES.MASTERY_SCORE_THRESHOLD}% composite mastery.</p>
          </div>
        </div>
      </section>

      {/* Program Competencies Table */}
      <section className="border border-emerald-800 bg-[#0b1d15] p-5 space-y-3">
        <div className="flex items-center gap-2 text-amber-300">
          <Target className="w-4 h-4" />
          <h2 className="text-xs font-black uppercase tracking-widest">
            PLMun CITCS Program Competencies (BSCS / BSIT)
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {competencies.map((comp) => (
            <div key={comp.id} className="border border-emerald-900 bg-[#07150f] p-3.5 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-amber-300">{comp.code}</span>
                <span className="text-[10px] text-emerald-300/70">{comp.program}</span>
              </div>
              <p className="text-xs font-bold text-emerald-50">{comp.title}</p>
              <p className="text-[11px] leading-5 text-emerald-100/70">{comp.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Syllabus Topic Mapping Editor */}
      <section className="border border-emerald-800 bg-[#0b1d15] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-emerald-300">
            <BookOpen className="w-4 h-4" />
            <h2 className="text-xs font-black uppercase tracking-widest">
              Subject Syllabus &amp; CLO Mapping
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {PILOT_SUBJECTS.map((subj) => (
              <button
                key={subj.code}
                type="button"
                onClick={() => {
                  setSelectedSubject(subj.code as 'CP1' | 'DS' | 'DBM');
                  setShowEntrancePassPanel(false);
                  setShowStudyScrollPanel(false);
                }}
                className={`border px-3 py-1.5 text-xs font-bold ${
                  selectedSubject === subj.code && !showEntrancePassPanel && !showStudyScrollPanel
                    ? 'border-amber-400 bg-amber-400 text-amber-950'
                    : 'border-emerald-800 bg-[#07150f] text-emerald-200 hover:border-emerald-500'
                }`}
              >
                {subj.code} · {subj.name}
              </button>
            ))}

            {/* Integrated Entrance Pass Button (Inside Subject Syllabus & CLO Mapping — No Separate Tab!) */}
            <button
              type="button"
              onClick={() => {
                setShowStudyScrollPanel(false);
                setShowEntrancePassPanel((prev) => !prev);
              }}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-black uppercase tracking-wider transition ${
                showEntrancePassPanel
                  ? 'border-purple-300 bg-purple-500 text-white shadow-[0_0_14px_rgba(168,85,247,0.5)]'
                  : 'border-purple-500/80 bg-purple-950/80 text-purple-200 hover:border-amber-400 hover:text-amber-200'
              }`}
            >
              <ScrollText className="w-3.5 h-3.5" />
              <span>Entrance Pass</span>
              <span className="border border-current/40 bg-black/30 px-1.5 py-0.5 text-[9px]">
                {entranceResults.length} PASSED
              </span>
            </button>

            {/* Integrated Study Scroll Button (Post Modules & Materials Directly Per Realm) */}
            <button
              type="button"
              onClick={() => {
                setShowEntrancePassPanel(false);
                setShowStudyScrollPanel((prev) => !prev);
              }}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-black uppercase tracking-wider transition ${
                showStudyScrollPanel
                  ? 'border-amber-300 bg-amber-400 text-amber-950 shadow-[0_0_14px_rgba(251,191,36,0.45)]'
                  : 'border-amber-500/80 bg-amber-950/70 text-amber-200 hover:border-amber-300 hover:text-amber-100'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Study Scroll</span>
              <span className="border border-current/40 bg-black/30 px-1.5 py-0.5 text-[9px]">
                {studyMaterials.length} POSTED
              </span>
            </button>
          </div>
        </div>

        {showStudyScrollPanel ? (
          <div className="space-y-4">
            {/* ── AI AUTO-PILOT SCHEDULE BAR (Sunday 5:00 PM Default, Anti-Overload Gated) ── */}
            <div className="border border-purple-500/70 bg-gradient-to-r from-[#170d26] via-[#12101d] to-[#171209] p-4 space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 border border-purple-400/70 bg-purple-950/90 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-purple-200">
                      <Brain className="w-3 h-3" /> AI Auto-Pilot · Weekly Release
                    </span>
                    <span className="inline-flex items-center gap-1 border border-amber-400/60 bg-amber-950/70 px-2 py-0.5 text-[9px] font-black uppercase text-amber-200">
                      <Clock className="w-3 h-3" /> Every {DAY_OF_WEEK_LABELS[scrollSchedule.releaseDayOfWeek]} · {formatTime12h(scrollSchedule.releaseTime)}
                    </span>
                    <span className="border border-sky-500/50 bg-sky-950/70 px-2 py-0.5 text-[9px] font-bold text-sky-200">
                      Active Week {windowConfig.activeWeek} ({TERM_PERIOD_LABELS[windowConfig.activeTerm].label})
                    </span>
                  </div>
                  <p className="text-xs text-purple-100/85">
                    Auto-publishes <strong>only up to Week {windowConfig.activeWeek}</strong> every{' '}
                    <strong>{DAY_OF_WEEK_LABELS[scrollSchedule.releaseDayOfWeek]} at {formatTime12h(scrollSchedule.releaseTime)}</strong>{' '}
                    so students can review before Monday without feeling overwhelmed. Future Realms &amp; weeks stay hidden unless you click{' '}
                    <strong className="text-amber-200">Release Early (Advance Study)</strong>.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={savingScroll}
                    onClick={() => void handleAiSyncUpToActiveWeek()}
                    className="inline-flex items-center gap-1.5 border border-emerald-400 bg-emerald-400 px-3 py-2 text-[10px] font-black uppercase text-emerald-950 hover:bg-emerald-300 disabled:opacity-50"
                  >
                    {savingScroll ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>AI Sync Up To Week {windowConfig.activeWeek}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCustomScrollForm((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 border px-3 py-2 text-[10px] font-black uppercase transition ${
                      showCustomScrollForm
                        ? 'border-amber-300 bg-amber-400 text-amber-950'
                        : 'border-amber-500/70 bg-amber-950/70 text-amber-200 hover:border-amber-300'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{showCustomScrollForm ? 'Hide Custom Form' : '+ Add Custom Material (Optional)'}</span>
                  </button>
                </div>
              </div>

              {/* Compact Schedule Customizer Row */}
              <div className="flex flex-wrap items-center gap-3 border-t border-purple-800/60 pt-3 text-[11px]">
                <label className="inline-flex items-center gap-2 font-bold text-purple-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={scrollSchedule.autoReleaseEnabled}
                    onChange={(e) => handleScheduleChange({ autoReleaseEnabled: e.target.checked })}
                    className="accent-emerald-400"
                  />
                  <span>AI Auto-Release ON</span>
                </label>

                <label className="inline-flex items-center gap-1.5 text-purple-200/80">
                  <span>Release Day:</span>
                  <select
                    value={scrollSchedule.releaseDayOfWeek}
                    onChange={(e) => handleScheduleChange({ releaseDayOfWeek: Number(e.target.value) })}
                    className="border border-purple-700 bg-[#0b0714] px-2 py-1 text-[11px] font-bold text-amber-200"
                  >
                    {DAY_OF_WEEK_LABELS.map((day, idx) => (
                      <option key={day} value={idx}>
                        {day}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="inline-flex items-center gap-1.5 text-purple-200/80">
                  <span>Time:</span>
                  <input
                    type="time"
                    value={scrollSchedule.releaseTime}
                    onChange={(e) => handleScheduleChange({ releaseTime: e.target.value || '17:00' })}
                    className="border border-purple-700 bg-[#0b0714] px-2 py-1 text-[11px] font-bold text-amber-200"
                  />
                </label>

                <span className="text-[10px] text-emerald-300/80 ml-auto">
                  Tip: Advance <strong>Current Syllabus Week</strong> above &amp; click <strong>Apply Schedule</strong> to trigger live auto-release!
                </span>
              </div>
            </div>

            {/* ── COLLAPSIBLE OPTIONAL CUSTOM MATERIAL FORM ── */}
            {showCustomScrollForm && (
              <form
                onSubmit={handleCreateStudyScroll}
                className="border border-amber-700/70 bg-[#12100a] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Plus className="w-4 h-4" />
                    Add Custom Professor Material (Optional Override)
                  </p>
                  <button
                    type="button"
                    onClick={handleAiAutoFillScroll}
                    className="inline-flex items-center gap-1 border border-purple-400/70 bg-purple-950/80 px-2.5 py-1 text-[10px] font-black uppercase text-purple-100 hover:bg-purple-500 hover:text-white"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>AI Auto-Fill Draft</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <label className="text-[11px] font-bold text-amber-200/80 space-y-1">
                    <span>Target Realm</span>
                    <select
                      value={scrollTopicId}
                      onChange={(e) => setScrollTopicId(e.target.value as Cp1TopicId)}
                      className="w-full border border-amber-800 bg-[#080705] px-2.5 py-2 text-xs text-amber-50"
                    >
                      {(Object.keys(REALM_PROFESSORS) as Cp1TopicId[]).map((tid) => {
                        const topic = CANONICAL_TOPICS.find((t) => t.id === tid);
                        return (
                          <option key={tid} value={tid}>
                            {topic?.realm_title || tid}
                          </option>
                        );
                      })}
                    </select>
                  </label>

                  <label className="text-[11px] font-bold text-amber-200/80 space-y-1">
                    <span>Dedicated Week (1–18)</span>
                    <input
                      type="number"
                      min={1}
                      max={18}
                      value={scrollReleaseWeek}
                      onChange={(e) =>
                        setScrollReleaseWeek(Math.max(1, Math.min(18, Number(e.target.value) || 1)))
                      }
                      className="w-full border border-amber-800 bg-[#080705] px-2.5 py-2 text-xs text-amber-50"
                    />
                  </label>

                  <label className="text-[11px] font-bold text-amber-200/80 space-y-1">
                    <span>Material Type</span>
                    <select
                      value={scrollType}
                      onChange={(e) => setScrollType(e.target.value as StudyMaterialType)}
                      className="w-full border border-amber-800 bg-[#080705] px-2.5 py-2 text-xs text-amber-50"
                    >
                      {(Object.keys(STUDY_MATERIAL_TYPE_META) as StudyMaterialType[]).map((t) => (
                        <option key={t} value={t}>
                          {STUDY_MATERIAL_TYPE_META[t].label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-[11px] font-bold text-amber-200/80 space-y-1">
                    <span>Title *</span>
                    <input
                      type="text"
                      required
                      value={scrollTitle}
                      onChange={(e) => setScrollTitle(e.target.value)}
                      placeholder="e.g., Week 4 Custom Slides: Branching"
                      className="w-full border border-amber-800 bg-[#080705] px-2.5 py-2 text-xs text-amber-50 placeholder:text-stone-500"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <label className="text-[11px] font-bold text-amber-200/80 space-y-1">
                    <span>Lecture Notes / Instructions</span>
                    <textarea
                      rows={3}
                      value={scrollContent}
                      onChange={(e) => setScrollContent(e.target.value)}
                      placeholder="Summarize key concepts, reminders, or reading guide for students..."
                      className="w-full border border-amber-800 bg-[#080705] px-2.5 py-2 text-xs text-amber-50 placeholder:text-stone-500"
                    />
                  </label>

                  <label className="text-[11px] font-bold text-amber-200/80 space-y-1">
                    <span>Optional Code Example (C++)</span>
                    <textarea
                      rows={3}
                      value={scrollCode}
                      onChange={(e) => setScrollCode(e.target.value)}
                      placeholder={'if (score >= 75) {\n  cout << "Passed";\n}'}
                      className="w-full border border-amber-800 bg-[#080705] px-2.5 py-2 font-mono text-xs text-emerald-200 placeholder:text-stone-500"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                  <label className="text-[11px] font-bold text-amber-200/80 space-y-1">
                    <span>Attachment / Slides / Video URL (Optional)</span>
                    <input
                      type="url"
                      value={scrollAttachmentUrl}
                      onChange={(e) => setScrollAttachmentUrl(e.target.value)}
                      placeholder="https://drive.google.com/... or YouTube link"
                      className="w-full border border-amber-800 bg-[#080705] px-2.5 py-2 text-xs text-amber-50 placeholder:text-stone-500"
                    />
                  </label>

                  <label className="text-[11px] font-bold text-amber-200/80 space-y-1">
                    <span>Attachment Button Label</span>
                    <input
                      type="text"
                      value={scrollAttachmentLabel}
                      onChange={(e) => setScrollAttachmentLabel(e.target.value)}
                      placeholder="e.g., Download PDF Slides"
                      className="w-full border border-amber-800 bg-[#080705] px-2.5 py-2 text-xs text-amber-50 placeholder:text-stone-500"
                    />
                  </label>

                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 text-xs text-amber-100 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={scrollPublishNow}
                        onChange={(e) => setScrollPublishNow(e.target.checked)}
                        className="accent-amber-400"
                      />
                      <span>
                        {scrollReleaseWeek > windowConfig.activeWeek
                          ? 'Release Early (Advance Study)'
                          : 'Publish now'}
                      </span>
                    </label>
                    <button
                      type="submit"
                      disabled={savingScroll || !scrollTitle.trim()}
                      className="inline-flex items-center gap-1.5 border border-amber-400 bg-amber-400 px-3.5 py-2 text-xs font-black uppercase text-amber-950 hover:bg-amber-300 disabled:opacity-50"
                    >
                      {savingScroll ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                      <span>Post Scroll</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* ── PRELIMS / MIDTERMS / FINALS TERM FILTER + REALM FILTER ── */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setScrollTermFilter('all')}
                    className={`border px-3 py-1.5 text-[10px] font-black uppercase transition ${
                      scrollTermFilter === 'all'
                        ? 'border-sky-400 bg-sky-400 text-slate-950'
                        : 'border-sky-900 bg-[#071520] text-sky-200 hover:border-sky-500'
                    }`}
                  >
                    All Terms (W1–18)
                  </button>
                  {(['prelim', 'midterm', 'finals'] as StudyTermPeriod[]).map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setScrollTermFilter(term)}
                      className={`border px-3 py-1.5 text-[10px] font-black uppercase transition ${
                        scrollTermFilter === term
                          ? 'border-sky-400 bg-sky-400 text-slate-950'
                          : 'border-sky-900 bg-[#071520] text-sky-200 hover:border-sky-500'
                      }`}
                    >
                      {STUDY_TERM_META[term].shortLabel}
                    </button>
                  ))}
                </div>
                <span className="text-[10px] font-mono text-emerald-200/75">
                  {studyMaterials.filter((m) => m.isPublished && !m.isHeld).length} LIVE ·{' '}
                  {studyMaterials.filter((m) => m.isAdvanceStudy && m.isPublished).length} ADVANCE STUDY
                </span>
              </div>

              {/* Uniform 6-Column Realm Filter Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                <button
                  type="button"
                  onClick={() => setScrollRealmFilter('all')}
                  className={`flex items-center justify-center gap-1.5 border px-2 py-2 text-[10px] font-black uppercase transition ${
                    scrollRealmFilter === 'all'
                      ? 'border-amber-400 bg-amber-400 text-amber-950'
                      : 'border-amber-900 bg-[#120e07] text-amber-200 hover:border-amber-400'
                  }`}
                >
                  <span>All Realms ({studyMaterials.length})</span>
                </button>
                {(Object.keys(REALM_PROFESSORS) as Cp1TopicId[]).map((tid) => {
                  const prof = REALM_PROFESSORS[tid];
                  const style = PROFESSOR_BADGE_STYLES[tid];
                  const count = studyMaterials.filter((m) => m.topicId === tid).length;
                  const active = scrollRealmFilter === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => {
                        setScrollRealmFilter(tid);
                        setScrollTopicId(tid);
                      }}
                      className={`flex items-center justify-center gap-1.5 border px-2 py-1.5 text-[10px] font-bold transition ${
                        active
                          ? `${style.border} ${style.pill} ${style.glow}`
                          : 'border-emerald-900 bg-[#07150f] text-emerald-200/80 hover:border-amber-500'
                      }`}
                    >
                      <img
                        src={prof.iconImage}
                        alt={prof.name}
                        className="h-5 w-5 shrink-0 object-cover"
                        style={{ imageRendering: 'pixelated' }}
                      />
                      <span className="truncate">{prof.name.split(' ').slice(-1)[0]}</span>
                      <span className="font-mono text-[9px] opacity-80">({count})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ── WEEK-BY-WEEK SEGREGATED TIMELINE (Week 1, Week 2, Week 3...) ── */}
            {(() => {
              const allBlueprints = getAllWeeklyBlueprints();
              const weekNumbersSet = new Set<number>([
                ...allBlueprints.map((b) => b.releaseWeek),
                ...studyMaterials.map((m) => resolveScrollWeek(m)),
              ]);
              const sortedWeeks = Array.from(weekNumbersSet)
                .sort((a, b) => a - b)
                .filter((w) => {
                  const term = inferStudyTermFromWeek(w);
                  if (scrollTermFilter !== 'all' && term !== scrollTermFilter) return false;
                  if (scrollRealmFilter !== 'all') {
                    const hasBp = allBlueprints.some(
                      (b) => b.releaseWeek === w && b.topicId === scrollRealmFilter
                    );
                    const hasMat = studyMaterials.some(
                      (m) => resolveScrollWeek(m) === w && m.topicId === scrollRealmFilter
                    );
                    return hasBp || hasMat;
                  }
                  return true;
                });

              const nextUpcomingWeek = sortedWeeks.find((w) => w > windowConfig.activeWeek);

              return (
                <div className="space-y-3">
                  {sortedWeeks.map((week) => {
                    const term = inferStudyTermFromWeek(week);
                    const blueprintsForWeek = allBlueprints.filter(
                      (b) =>
                        b.releaseWeek === week &&
                        (scrollRealmFilter === 'all' || b.topicId === scrollRealmFilter)
                    );
                    const materialsForWeek = studyMaterials.filter(
                      (m) =>
                        resolveScrollWeek(m) === week &&
                        (scrollRealmFilter === 'all' || m.topicId === scrollRealmFilter)
                    );
                    const primaryTopicId = (blueprintsForWeek[0]?.topicId ||
                      materialsForWeek[0]?.topicId ||
                      'cp1_variables') as Cp1TopicId;
                    const topicMeta = CANONICAL_TOPICS.find((t) => t.id === primaryTopicId);
                    const isCurrentWeek = week === windowConfig.activeWeek;
                    const isPastWeek = week < windowConfig.activeWeek;
                    const isFutureWeek = week > windowConfig.activeWeek;
                    const isUpNext = week === nextUpcomingWeek;
                    const hasPublished = materialsForWeek.some((m) => m.isPublished && !m.isHeld);
                    const hasAdvance = materialsForWeek.some((m) => m.isPublished && m.isAdvanceStudy);
                    const hasHeld = materialsForWeek.length > 0 && materialsForWeek.every((m) => m.isHeld || !m.isPublished);
                    const releaseDateLabel = formatScheduledReleaseLabel(
                      week,
                      scrollSchedule,
                      windowConfig.activeWeek
                    );

                    return (
                      <div
                        key={week}
                        className={`border p-3.5 space-y-2.5 ${
                          isCurrentWeek
                            ? 'border-amber-400/90 bg-[#14170c]'
                            : isFutureWeek && !hasAdvance
                              ? 'border-slate-800 bg-[#090d12]'
                              : 'border-emerald-800/80 bg-[#081711]'
                        }`}
                      >
                        {/* Dedicated Week Header */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`border px-2 py-0.5 text-[10px] font-black uppercase ${
                                isCurrentWeek
                                  ? 'border-amber-300 bg-amber-400 text-amber-950'
                                  : isPastWeek
                                    ? 'border-emerald-600/70 bg-emerald-950/80 text-emerald-200'
                                    : 'border-slate-600 bg-slate-900 text-slate-200'
                              }`}
                            >
                              WEEK {week}
                            </span>
                            <span className="border border-sky-700/60 bg-sky-950/60 px-1.5 py-0.5 text-[9px] font-bold uppercase text-sky-200">
                              {STUDY_TERM_META[term].label}
                            </span>
                            <span className="text-xs font-black text-amber-100">
                              {topicMeta?.realm_title || primaryTopicId}
                            </span>
                          </div>

                          {/* Dedicated Week Status Pill */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            {isCurrentWeek && hasPublished && (
                              <span className="inline-flex items-center gap-1 border border-emerald-400 bg-emerald-950 px-2 py-0.5 text-[9px] font-black uppercase text-emerald-200">
                                <CheckCircle2 className="w-3 h-3" /> This Week · Published ✓
                              </span>
                            )}
                            {isPastWeek && hasPublished && (
                              <span className="inline-flex items-center gap-1 border border-emerald-600/70 bg-emerald-950/70 px-2 py-0.5 text-[9px] font-black uppercase text-emerald-300">
                                <CheckCircle2 className="w-3 h-3" /> Published ✓ (Past Week)
                              </span>
                            )}
                            {isFutureWeek && hasAdvance && (
                              <span className="inline-flex items-center gap-1 border border-amber-400 bg-amber-950 px-2 py-0.5 text-[9px] font-black uppercase text-amber-200">
                                <Sparkles className="w-3 h-3" /> Advance Study ✓
                              </span>
                            )}
                            {hasHeld && (
                              <span className="inline-flex items-center gap-1 border border-rose-500/70 bg-rose-950/70 px-2 py-0.5 text-[9px] font-black uppercase text-rose-200">
                                <EyeOff className="w-3 h-3" /> Held / Paused
                              </span>
                            )}
                            {!hasPublished && !hasHeld && isFutureWeek && (
                              <span
                                className={`inline-flex items-center gap-1 border px-2 py-0.5 text-[9px] font-black uppercase ${
                                  isUpNext
                                    ? 'border-purple-400/80 bg-purple-950/80 text-purple-200'
                                    : 'border-slate-700 bg-slate-900 text-slate-300'
                                }`}
                              >
                                {isUpNext ? <Clock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                                {isUpNext
                                  ? `Up Next · ${releaseDateLabel}`
                                  : `Locked (Auto-releases ${releaseDateLabel})`}
                              </span>
                            )}
                            {!hasPublished && !hasHeld && !isFutureWeek && (
                              <span className="inline-flex items-center gap-1 border border-amber-500/70 bg-amber-950/70 px-2 py-0.5 text-[9px] font-black uppercase text-amber-200">
                                Ready to Publish
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Posted Materials in This Week */}
                        {materialsForWeek.length > 0 ? (
                          <div className="space-y-2">
                            {materialsForWeek.map((item) => {
                              const prof = REALM_PROFESSORS[item.topicId as Cp1TopicId];
                              const style = PROFESSOR_BADGE_STYLES[item.topicId as Cp1TopicId];
                              const meta =
                                STUDY_MATERIAL_TYPE_META[item.materialType] ||
                                STUDY_MATERIAL_TYPE_META.notes;
                              return (
                                <div
                                  key={item.id}
                                  className={`border border-emerald-900/80 bg-[#06120d] p-3 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 ${style?.leftBar || ''}`}
                                >
                                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                    {prof && (
                                      <img
                                        src={prof.iconImage}
                                        alt={prof.name}
                                        className={`h-9 w-9 shrink-0 object-cover border ${style.border}`}
                                        style={{ imageRendering: 'pixelated' }}
                                      />
                                    )}
                                    <div className="min-w-0 space-y-1">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className={`border px-1.5 py-0.5 text-[9px] font-black uppercase ${meta.badgeClass}`}>
                                          {meta.label}
                                        </span>
                                        <span className="text-[10px] text-emerald-200/60">
                                          by {item.authorName}
                                        </span>
                                      </div>
                                      <h4 className="text-xs sm:text-sm font-black text-emerald-50">
                                        {item.title}
                                      </h4>
                                      {item.content && (
                                        <p className="text-[11px] text-emerald-100/75 line-clamp-2">
                                          {item.content}
                                        </p>
                                      )}
                                      {item.attachmentUrl && (
                                        <a
                                          href={item.attachmentUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-300 hover:underline"
                                        >
                                          <ExternalLink className="w-3 h-3" />
                                          <span>{item.attachmentLabel || item.attachmentUrl}</span>
                                        </a>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => void handleToggleScrollPublished(item)}
                                      className="inline-flex items-center gap-1 border border-emerald-700 bg-[#05100b] px-2.5 py-1.5 text-[10px] font-bold uppercase text-emerald-200 hover:border-amber-400 hover:text-amber-200"
                                    >
                                      {item.isPublished ? (
                                        <>
                                          <EyeOff className="w-3 h-3" />
                                          <span>Hold</span>
                                        </>
                                      ) : (
                                        <>
                                          <Eye className="w-3 h-3" />
                                          <span>{isFutureWeek ? 'Release Early' : 'Publish'}</span>
                                        </>
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleDeleteStudyScroll(item)}
                                      className="inline-flex items-center gap-1 border border-rose-800 bg-rose-950/60 px-2.5 py-1.5 text-[10px] font-bold uppercase text-rose-200 hover:bg-rose-600 hover:text-white"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      <span>Delete</span>
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          /* AI 3-Part Pack Preview when this week hasn't been published yet */
                          blueprintsForWeek.length > 0 && (
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border border-dashed border-slate-700/80 bg-black/25 p-3">
                              <div className="min-w-0 space-y-1">
                                <p className="text-xs font-bold text-slate-200">
                                  {blueprintsForWeek[0].title}
                                </p>
                                <div className="flex flex-wrap items-center gap-1.5 text-[9px] font-black uppercase">
                                  <span className="border border-amber-500/50 bg-amber-950/60 px-1.5 py-0.5 text-amber-200">
                                    Lecture Notes
                                  </span>
                                  <span className="border border-rose-500/50 bg-rose-950/60 px-1.5 py-0.5 text-rose-200">
                                    Video / Reference Guide
                                  </span>
                                  <span className="border border-emerald-500/50 bg-emerald-950/60 px-1.5 py-0.5 text-emerald-200">
                                    Lab Handout
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-400">
                                  {isFutureWeek
                                    ? `3-part weekly pack hidden from students until ${releaseDateLabel} (prevents overwhelm).`
                                    : '3-part weekly Study Pack ready to publish for students.'}
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={savingScroll}
                                onClick={() =>
                                  void handleAiPublishWeekPack(week, primaryTopicId, isFutureWeek)
                                }
                                className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-[10px] font-black uppercase shrink-0 transition disabled:opacity-50 ${
                                  isFutureWeek
                                    ? 'border-amber-500/70 bg-amber-950/60 text-amber-200 hover:bg-amber-400 hover:text-amber-950'
                                    : 'border-emerald-400 bg-emerald-500 text-emerald-950 hover:bg-emerald-400'
                                }`}
                              >
                                <Sparkles className="w-3 h-3" />
                                <span>
                                  {isFutureWeek
                                    ? 'Release Early (Advance Study)'
                                    : `AI Publish Week ${week} (3 Pack)`}
                                </span>
                              </button>
                            </div>
                          )
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        ) : showEntrancePassPanel ? (
          <div className="space-y-4">
            {/* Per-Realm Individual Entrance Pass Controls (Consistent 5-Row Layout Matching Syllabus Mapping) */}
            <div className="space-y-2.5">
              {(Object.keys(REALM_PROFESSORS) as Cp1TopicId[]).map((tid) => {
                const prof = REALM_PROFESSORS[tid];
                const style = PROFESSOR_BADGE_STYLES[tid];
                const ProfIcon = style.icon;
                const topic = CANONICAL_TOPICS.find((t) => t.id === tid);
                const alignment = alignments.find((a) => a.topicId === tid);
                const mode = entranceModes[tid] || 'auto';
                const count = entranceResults.filter((r) => r.topicId === tid).length;
                const isSaving = savingEntranceTopicId === tid;

                return (
                  <div
                    key={tid}
                    className={`border border-purple-900/80 bg-[#120b1e] p-3.5 flex flex-wrap items-center justify-between gap-3 ${style.leftBar}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={prof.iconImage}
                        alt={prof.name}
                        className={`h-12 w-12 shrink-0 object-cover border ${style.border} ${style.glow}`}
                        style={{ imageRendering: 'pixelated' }}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-black text-sky-300">
                            {alignment?.cloCode || tid.toUpperCase()}
                          </span>
                          <span className={`inline-flex items-center gap-1 border px-1.5 py-0.5 text-[9px] font-black uppercase ${style.pill}`}>
                            <ProfIcon className="w-3 h-3" />
                            {prof.name}
                          </span>
                          <span className="border border-emerald-700/70 bg-emerald-950/60 px-1.5 py-0.5 text-[9px] font-bold text-emerald-200">
                            {count} Passed
                          </span>
                        </div>
                        <p className="text-sm font-bold text-amber-50 mt-0.5 truncate">
                          {topic?.realm_title || tid} — Entrance Pass (30 MCQs)
                        </p>
                        <p className="text-[11px] text-purple-200/70">
                          {prof.title} · {prof.stampStyleLabel}
                        </p>
                      </div>
                    </div>

                    {/* Individual Per-Realm Auto / Open / Lock / Close Segmented Control */}
                    <div className="inline-flex border border-purple-800 bg-[#080410]">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => void handleEntranceModeChange(tid, 'auto')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold uppercase transition ${
                          mode === 'auto'
                            ? 'bg-sky-500 text-slate-950'
                            : 'text-sky-200/70 hover:text-white'
                        }`}
                      >
                        <Clock className="w-3 h-3" /> Auto
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => void handleEntranceModeChange(tid, 'open')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold uppercase border-l border-purple-800 transition ${
                          mode === 'open'
                            ? 'bg-emerald-400 text-emerald-950'
                            : 'text-emerald-200/70 hover:text-white'
                        }`}
                      >
                        <Unlock className="w-3 h-3" /> Open
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => void handleEntranceModeChange(tid, 'locked')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold uppercase border-l border-purple-800 transition ${
                          mode === 'locked'
                            ? 'bg-amber-400 text-amber-950'
                            : 'text-amber-200/70 hover:text-white'
                        }`}
                      >
                        <Lock className="w-3 h-3" /> Lock
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => void handleEntranceModeChange(tid, 'closed')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold uppercase border-l border-purple-800 transition ${
                          mode === 'closed'
                            ? 'bg-rose-500 text-white'
                            : 'text-rose-200/70 hover:text-white'
                        }`}
                      >
                        <XCircle className="w-3 h-3" /> Close
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Uniform 6-Column Examiner Filter Grid (Zero Awkward Wrapping) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              <button
                type="button"
                onClick={() => setEntranceRealmFilter('all')}
                className={`flex items-center justify-center gap-1.5 border px-2 py-2 text-[10px] font-black uppercase transition ${
                  entranceRealmFilter === 'all'
                    ? 'border-amber-400 bg-amber-400 text-amber-950'
                    : 'border-purple-800 bg-[#0b0714] text-purple-200 hover:border-amber-400'
                }`}
              >
                <span>All ({entranceResults.length})</span>
              </button>
              {(Object.keys(REALM_PROFESSORS) as Cp1TopicId[]).map((tid) => {
                const prof = REALM_PROFESSORS[tid];
                const style = PROFESSOR_BADGE_STYLES[tid];
                const count = entranceResults.filter((r) => r.topicId === tid).length;
                const active = entranceRealmFilter === tid;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => setEntranceRealmFilter(tid)}
                    className={`flex items-center justify-center gap-1.5 border px-2 py-1.5 text-[10px] font-bold transition ${
                      active
                        ? `${style.border} ${style.pill} ${style.glow}`
                        : 'border-purple-900 bg-[#0b0714] text-purple-200/80 hover:border-purple-500'
                    }`}
                  >
                    <img
                      src={prof.iconImage}
                      alt={prof.name}
                      className="h-5 w-5 shrink-0 object-cover"
                      style={{ imageRendering: 'pixelated' }}
                    />
                    <span className="truncate">{prof.name.split(' ').slice(-1)[0]}</span>
                    <span className="font-mono text-[9px] opacity-80">({count})</span>
                  </button>
                );
              })}
            </div>

            {/* AI Student Capability Notifications + Export CSV & Allow Retake */}
            <div className="border border-purple-800/80 bg-[#0c0716] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] font-black uppercase tracking-wider text-sky-300">
                  AI Student Capability Alerts (
                  {
                    entranceResults.filter(
                      (r) => entranceRealmFilter === 'all' || r.topicId === entranceRealmFilter
                    ).length
                  }{' '}
                  completed)
                </p>
                {entranceResults.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportEntranceCsv}
                    className="border border-emerald-500/70 bg-emerald-950/80 px-2.5 py-1 text-[9px] font-black uppercase text-emerald-200 hover:border-amber-400 hover:text-amber-200"
                  >
                    Export AI Report (CSV)
                  </button>
                )}
              </div>
              {entranceResults.filter(
                (r) => entranceRealmFilter === 'all' || r.topicId === entranceRealmFilter
              ).length === 0 ? (
                <p className="text-xs text-purple-200/60">
                  No students have completed this Entrance Pass yet. Once completed, their High / Medium / Low capability marks will appear here automatically.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {entranceResults
                    .filter((r) => entranceRealmFilter === 'all' || r.topicId === entranceRealmFilter)
                    .slice(0, 16)
                    .map((res) => {
                      const prof = REALM_PROFESSORS[res.topicId as Cp1TopicId];
                      const style = PROFESSOR_BADGE_STYLES[res.topicId as Cp1TopicId];
                      const ProfIcon = style?.icon || Sparkles;
                      return (
                        <div
                          key={`${res.studentId}-${res.topicId}`}
                          className={`border border-purple-800/70 bg-[#150e24] p-3 text-xs space-y-1.5 ${style?.leftBar || ''}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              {prof && (
                                <img
                                  src={prof.iconImage}
                                  alt={prof.name}
                                  className={`h-8 w-8 shrink-0 object-cover border ${style.border}`}
                                  style={{ imageRendering: 'pixelated' }}
                                />
                              )}
                              <div className="min-w-0">
                                <span className="font-black text-amber-100 block truncate">
                                  {res.studentName}
                                </span>
                                <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase text-purple-200/90">
                                  <ProfIcon className="w-3 h-3" />
                                  {res.realmTitle} · {prof?.name || res.cloCode}
                                </span>
                              </div>
                            </div>
                            <span
                              className={`shrink-0 border px-2 py-0.5 text-[9px] font-black uppercase ${
                                res.capabilityBand === 'high'
                                  ? 'border-emerald-400 bg-emerald-950 text-emerald-300'
                                  : res.capabilityBand === 'medium'
                                    ? 'border-amber-400 bg-amber-950 text-amber-300'
                                    : 'border-rose-400 bg-rose-950 text-rose-300'
                              }`}
                            >
                              {res.capabilityBand} ({res.score}/{res.total} · {res.percentage}%)
                            </span>
                          </div>
                          <p className="text-[11px] leading-4 text-purple-100/80">{res.aiSummary}</p>
                          <div className="flex items-center justify-between pt-1">
                            <span className="text-[9px] font-mono text-stone-400">
                              {res.tabSwitches ? `${res.tabSwitches} tab switch(es)` : 'Verified (0 tab switches)'}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleAllowEntranceRetake(res.studentId, res.topicId, res.studentName, res.realmTitle)
                              }
                              className="border border-amber-500/70 bg-amber-950/60 px-2 py-0.5 text-[9px] font-bold uppercase text-amber-200 hover:bg-amber-400 hover:text-amber-950"
                            >
                              Allow Retake
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
        ) : loading ? (
          <div className="py-8 text-center text-xs text-emerald-200/70">Loading syllabus mappings...</div>
        ) : (
          <div className="space-y-3">
            {subjectAlignments.map((alignment) => {
              const topic = CANONICAL_TOPICS.find((t) => t.id === alignment.topicId);
              const access = evaluateRealmAccess(alignment, windowConfig);
              const currentMode: RealmAccessMode = alignment.accessMode || 'auto';
              const prof = REALM_PROFESSORS[alignment.topicId as Cp1TopicId];
              const profStyle = PROFESSOR_BADGE_STYLES[alignment.topicId as Cp1TopicId];
              const ProfIcon = profStyle?.icon || Sparkles;
              const realmPassCount = entranceResults.filter((r) => r.topicId === alignment.topicId).length;
              return (
                <div
                  key={alignment.topicId}
                  className={`border p-4 flex flex-col gap-3 ${profStyle?.leftBar || ''} ${
                    access.isOpen
                      ? 'border-emerald-800 bg-[#07150f]'
                      : 'border-amber-900/80 bg-[#14100b]'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      {/* Square Gilded Pixel-Art Realm Professor Icon Badge */}
                      {prof && profStyle && (
                        <button
                          type="button"
                          onClick={() => {
                            setEntranceRealmFilter(alignment.topicId as Cp1TopicId);
                            setShowEntrancePassPanel(true);
                          }}
                          title={`Entrance Examiner: ${prof.name} (${prof.stampStyleLabel}) — Click to view Entrance Pass`}
                          className={`group relative h-14 w-14 shrink-0 overflow-hidden border ${profStyle.border} ${profStyle.glow} bg-[#14101d] transition hover:scale-105`}
                        >
                          <img
                            src={prof.iconImage}
                            alt={prof.name}
                            className="h-full w-full object-cover"
                            style={{ imageRendering: 'pixelated' }}
                          />
                        </button>
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <span className="text-[10px] font-black text-sky-300">{alignment.cloCode}</span>
                          {alignment.competencyIds.map((cid) => (
                            <span
                              key={cid}
                              className="text-[9px] font-bold px-1.5 py-0.5 border border-emerald-700 bg-emerald-950 text-emerald-200"
                            >
                              {cid}
                            </span>
                          ))}
                          {prof && profStyle && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEntranceRealmFilter(alignment.topicId as Cp1TopicId);
                                  setShowStudyScrollPanel(false);
                                  setShowEntrancePassPanel(true);
                                }}
                                className={`inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 border transition hover:brightness-125 ${profStyle.pill}`}
                              >
                                <ProfIcon className="w-3 h-3" />
                                <span>{prof.name}</span>
                                <span className="opacity-75">· {realmPassCount} passed</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setScrollRealmFilter(alignment.topicId as Cp1TopicId);
                                  setScrollTopicId(alignment.topicId as Cp1TopicId);
                                  setShowEntrancePassPanel(false);
                                  setShowStudyScrollPanel(true);
                                }}
                                className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 border border-amber-500/60 bg-amber-950/60 text-amber-200 transition hover:border-amber-300 hover:bg-amber-400 hover:text-amber-950"
                              >
                                <BookOpen className="w-3 h-3" />
                                <span>
                                  Scrolls ({studyMaterials.filter((m) => m.topicId === alignment.topicId).length})
                                </span>
                              </button>
                            </>
                          )}
                          {access.isOpen ? (
                            <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 border border-emerald-500/70 bg-emerald-950/80 text-emerald-300">
                              <Unlock className="w-3 h-3" /> Open to Students
                            </span>
                          ) : currentMode === 'closed' ? (
                            <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 border border-stone-500/70 bg-stone-900 text-stone-200">
                              <XCircle className="w-3 h-3 text-emerald-400" /> Closed (Ruined)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 border border-amber-500/70 bg-amber-950/80 text-amber-200">
                              <Lock className="w-3 h-3" /> Locked (Not Opened)
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-bold text-emerald-50 mt-1">
                          {topic?.name || alignment.topicId} ({topic?.realm_title})
                        </h3>
                        <p className="text-xs text-emerald-100/70 mt-0.5">{alignment.cloStatement}</p>
                        {!access.isOpen && access.lockReason && (
                          <p className="text-[11px] text-rose-300/85 mt-1">{access.lockReason}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {/* Quick Professor Auto / Open / Lock (Not Yet Opened) / Close (Ended) Toggle */}
                      <div className="inline-flex border border-emerald-800 bg-[#05100b]">
                        <button
                          type="button"
                          disabled={savingTopicId === alignment.topicId}
                          onClick={() => void handleQuickAccessChange(alignment, 'auto')}
                          title="Automatically open once active syllabus week reaches Week Start; lock future weeks"
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold uppercase transition ${
                            currentMode === 'auto'
                              ? 'bg-sky-500 text-slate-950'
                              : 'text-sky-200/70 hover:text-white'
                          }`}
                        >
                          <Clock className="w-3 h-3" /> Auto
                        </button>
                        <button
                          type="button"
                          disabled={savingTopicId === alignment.topicId}
                          onClick={() => void handleQuickAccessChange(alignment, 'open')}
                          title="Manually open this realm for students immediately"
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold uppercase border-l border-emerald-800 transition ${
                            currentMode === 'open'
                              ? 'bg-emerald-400 text-emerald-950'
                              : 'text-emerald-200/70 hover:text-white'
                          }`}
                        >
                          <Unlock className="w-3 h-3" /> Open
                        </button>
                        <button
                          type="button"
                          disabled={savingTopicId === alignment.topicId}
                          onClick={() => void handleQuickAccessChange(alignment, 'locked')}
                          title="Lock / hold back this realm (not yet opened — chained gate)"
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold uppercase border-l border-emerald-800 transition ${
                            currentMode === 'locked'
                              ? 'bg-amber-400 text-amber-950'
                              : 'text-amber-200/70 hover:text-white'
                          }`}
                        >
                          <Lock className="w-3 h-3" /> Lock
                        </button>
                        <button
                          type="button"
                          disabled={savingTopicId === alignment.topicId}
                          onClick={() => void handleQuickAccessChange(alignment, 'closed')}
                          title="Close/end this realm after class coverage (ruined overgrown realm)"
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold uppercase border-l border-emerald-800 transition ${
                            currentMode === 'closed'
                              ? 'bg-rose-500 text-white'
                              : 'text-rose-200/70 hover:text-white'
                          }`}
                        >
                          <XCircle className="w-3 h-3" /> Close
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={savingTopicId === alignment.topicId}
                        onClick={() => void handleSaveTopic(alignment)}
                        className="inline-flex items-center gap-1.5 border border-amber-400/80 bg-amber-950/60 px-3 py-1.5 text-[10px] font-black uppercase text-amber-200 hover:bg-amber-400 hover:text-amber-950 disabled:opacity-50"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {savingTopicId === alignment.topicId ? 'Saving...' : 'Save Row'}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 text-xs">
                    <label className="flex flex-col gap-1">
                      <span className="text-[10px] text-emerald-300/70">Term Period</span>
                      <select
                        value={alignment.termPeriod}
                        onChange={(e) =>
                          handleTopicChange(alignment.topicId, {
                            termPeriod: e.target.value as SyllabusTermPeriod,
                          })
                        }
                        className="px-2.5 py-1.5 bg-[#05110c] border border-emerald-800 text-xs text-emerald-100"
                      >
                        <option value="prelim">Prelim</option>
                        <option value="midterm">Midterm</option>
                        <option value="finals">Finals</option>
                      </select>
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[10px] text-emerald-300/70">Week Start</span>
                      <input
                        type="number"
                        min={1}
                        max={18}
                        value={alignment.weekStart}
                        onChange={(e) =>
                          handleTopicChange(alignment.topicId, {
                            weekStart: Math.max(1, Math.min(18, Number(e.target.value) || 1)),
                          })
                        }
                        className="px-2.5 py-1.5 bg-[#05110c] border border-emerald-800 text-xs text-emerald-100"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[10px] text-emerald-300/70">Week End</span>
                      <input
                        type="number"
                        min={1}
                        max={18}
                        value={alignment.weekEnd}
                        onChange={(e) =>
                          handleTopicChange(alignment.topicId, {
                            weekEnd: Math.max(alignment.weekStart, Math.min(18, Number(e.target.value) || 1)),
                          })
                        }
                        className="px-2.5 py-1.5 bg-[#05110c] border border-emerald-800 text-xs text-emerald-100"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[10px] text-emerald-300/70">Target Mastery %</span>
                      <input
                        type="number"
                        min={50}
                        max={100}
                        value={alignment.targetMasteryScore}
                        onChange={(e) =>
                          handleTopicChange(alignment.topicId, {
                            targetMasteryScore: Math.max(50, Math.min(100, Number(e.target.value) || 75)),
                          })
                        }
                        className="px-2.5 py-1.5 bg-[#05110c] border border-emerald-800 text-xs text-emerald-100"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[10px] text-sky-300/80">Realm Timer</span>
                      <select
                        value={alignment.timerMode || 'auto'}
                        onChange={(e) =>
                          handleTopicChange(alignment.topicId, {
                            timerMode: e.target.value as RealmTimerMode,
                            customTimerMinutes:
                              e.target.value === 'custom'
                                ? alignment.customTimerMinutes || 5
                                : null,
                          })
                        }
                        className="px-2.5 py-1.5 bg-[#05110c] border border-sky-800 text-xs text-sky-100"
                      >
                        <option value="auto">Auto (8/12/15m)</option>
                        <option value="custom">Custom Mins</option>
                        <option value="off">No Timer</option>
                      </select>
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[10px] text-sky-300/80">Custom Mins</span>
                      <input
                        type="number"
                        min={1}
                        max={60}
                        disabled={(alignment.timerMode || 'auto') !== 'custom'}
                        value={alignment.customTimerMinutes ?? ''}
                        placeholder="Auto"
                        onChange={(e) =>
                          handleTopicChange(alignment.topicId, {
                            customTimerMinutes: Math.max(1, Math.min(60, Number(e.target.value) || 5)),
                          })
                        }
                        className="px-2.5 py-1.5 bg-[#05110c] border border-sky-800 text-xs text-sky-100 disabled:opacity-40"
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
