'use client';

import { createClient } from '@/lib/supabase/client';
import {
  ActiveSyllabusWindow,
  CANONICAL_SYLLABUS_ALIGNMENTS,
  DEFAULT_SYLLABUS_WINDOW,
  PROGRAM_COMPETENCIES,
  ProgramCompetency,
  RealmAccessMode,
  RealmTimerMode,
  SyllabusTermPeriod,
  SyllabusTopicAlignment,
  evaluateRealmAccess,
  inferTermFromWeek,
} from './syllabus';
import type { TopicAcademicScore } from './mastery-engine';
import type { ExtendedSubmission } from '@/lib/data-service';
import type { Quest } from '@/types';
import { CANONICAL_TOPICS } from '@/lib/constants';

export interface LoadedSyllabusConfig {
  window: ActiveSyllabusWindow;
  competencies: ProgramCompetency[];
  alignments: SyllabusTopicAlignment[];
  source: 'supabase' | 'canonical-default';
}

const LOCAL_SYLLABUS_WINDOW_KEY = 'smartlearn:syllabus_window_override';
const LOCAL_ACCESS_MODES_KEY = 'smartlearn:syllabus_access_modes';
const LOCAL_TIMER_CONFIGS_KEY = 'smartlearn:syllabus_timer_configs';

function readLocalTimerConfigs(): Record<string, { timerMode: RealmTimerMode; customTimerMinutes: number | null }> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_TIMER_CONFIGS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveLocalTimerConfig(
  topicId: string,
  timerMode: RealmTimerMode,
  customTimerMinutes: number | null
): void {
  if (typeof window === 'undefined') return;
  try {
    const current = readLocalTimerConfigs();
    current[topicId] = { timerMode, customTimerMinutes };
    window.localStorage.setItem(LOCAL_TIMER_CONFIGS_KEY, JSON.stringify(current));
  } catch {
    // ignore
  }
}

function readLocalAccessModes(): Record<string, RealmAccessMode> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_ACCESS_MODES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveLocalAccessMode(topicId: string, mode: RealmAccessMode): void {
  if (typeof window === 'undefined') return;
  try {
    const current = readLocalAccessModes();
    current[topicId] = mode;
    window.localStorage.setItem(LOCAL_ACCESS_MODES_KEY, JSON.stringify(current));
  } catch {
    // ignore
  }
}

function readLocalSyllabusWindow(): ActiveSyllabusWindow | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_SYLLABUS_WINDOW_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.activeWeek === 'number') {
      return {
        activeTerm: parsed.activeTerm || inferTermFromWeek(parsed.activeWeek),
        activeWeek: Math.max(1, Math.min(18, Math.round(parsed.activeWeek))),
        academicYear: parsed.academicYear || DEFAULT_SYLLABUS_WINDOW.academicYear,
        updatedAt: parsed.updatedAt,
      };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

/**
 * Loads the active syllabus schedule, program competencies, and topic alignments.
 * Reads from Supabase (Migration 27) when available and gracefully falls back
 * to canonical PLMun CITCS defaults if the tables have not been migrated yet.
 */
export async function loadSyllabusConfig(): Promise<LoadedSyllabusConfig> {
  const localWindow = readLocalSyllabusWindow();
  const fallback: LoadedSyllabusConfig = {
    window: localWindow || DEFAULT_SYLLABUS_WINDOW,
    competencies: PROGRAM_COMPETENCIES,
    alignments: CANONICAL_SYLLABUS_ALIGNMENTS,
    source: 'canonical-default',
  };

  try {
    const supabase = createClient();

    const [settingsRes, compRes, topicRes] = await Promise.all([
      supabase
        .from('syllabus_settings')
        .select('active_term, active_week, academic_year, updated_at')
        .eq('id', 'default')
        .maybeSingle(),
      supabase
        .from('program_competencies')
        .select('id, code, title, description, program')
        .order('code', { ascending: true }),
      supabase
        .from('syllabus_topics')
        .select('*'),
    ]);

    if (settingsRes.error && compRes.error && topicRes.error) {
      return fallback;
    }

    const windowConfig: ActiveSyllabusWindow = settingsRes.data
      ? {
          activeTerm: (settingsRes.data.active_term as SyllabusTermPeriod) || DEFAULT_SYLLABUS_WINDOW.activeTerm,
          activeWeek: Number(settingsRes.data.active_week) || DEFAULT_SYLLABUS_WINDOW.activeWeek,
          academicYear: settingsRes.data.academic_year || DEFAULT_SYLLABUS_WINDOW.academicYear,
          updatedAt: settingsRes.data.updated_at || undefined,
        }
      : fallback.window;

    const activeCompIds = new Set(PROGRAM_COMPETENCIES.map((c) => c.id));
    const competencies: ProgramCompetency[] =
      compRes.data && compRes.data.length > 0
        ? compRes.data
            .filter((row: any) => activeCompIds.has(row.id))
            .map((row: any) => ({
              id: row.id,
              code: row.code,
              title: row.title,
              description: row.description,
              program: row.program || 'BSCS / BSIT (CITCS)',
            }))
        : PROGRAM_COMPETENCIES;

    const localModes = readLocalAccessModes();
    const localTimers = readLocalTimerConfigs();
    const dbTopicMap = new Map<string, SyllabusTopicAlignment>();
    if (topicRes.data && topicRes.data.length > 0) {
      for (const row of topicRes.data as any[]) {
        const dbMode =
          row.access_mode === 'open' ||
          row.access_mode === 'locked' ||
          row.access_mode === 'closed' ||
          row.access_mode === 'auto'
            ? (row.access_mode as RealmAccessMode)
            : localModes[row.topic_id] || 'auto';
        const dbTimerMode: RealmTimerMode =
          row.timer_mode === 'auto' || row.timer_mode === 'custom' || row.timer_mode === 'off'
            ? row.timer_mode
            : localTimers[row.topic_id]?.timerMode || 'auto';
        const dbCustomMinutes =
          typeof row.custom_timer_minutes === 'number'
            ? row.custom_timer_minutes
            : localTimers[row.topic_id]?.customTimerMinutes ?? null;
        dbTopicMap.set(row.topic_id, {
          topicId: row.topic_id,
          subjectCode: row.subject_code,
          cloCode: row.clo_code,
          cloStatement: row.clo_statement,
          competencyIds: Array.isArray(row.competency_ids) ? row.competency_ids : [],
          termPeriod: (row.term_period as SyllabusTermPeriod) || 'prelim',
          weekStart: Number(row.week_start) || 1,
          weekEnd: Number(row.week_end) || 6,
          targetMasteryScore: Number(row.target_mastery_score) || 75,
          prerequisiteTopicIds: Array.isArray(row.prerequisite_topic_ids) ? row.prerequisite_topic_ids : [],
          accessMode: dbMode,
          timerMode: dbTimerMode,
          customTimerMinutes: dbCustomMinutes,
        });
      }
    }

    const mergedAlignments = CANONICAL_SYLLABUS_ALIGNMENTS.map((canonical) => {
      const fromDb = dbTopicMap.get(canonical.topicId);
      if (fromDb) return fromDb;
      return {
        ...canonical,
        accessMode: localModes[canonical.topicId] || canonical.accessMode || 'auto',
        timerMode: localTimers[canonical.topicId]?.timerMode || 'auto',
        customTimerMinutes: localTimers[canonical.topicId]?.customTimerMinutes ?? null,
      };
    });

    return {
      window: windowConfig,
      competencies,
      alignments: mergedAlignments,
      source: settingsRes.data || (topicRes.data && topicRes.data.length > 0) ? 'supabase' : 'canonical-default',
    };
  } catch {
    return fallback;
  }
}

export async function saveActiveSyllabusWindow(
  windowConfig: ActiveSyllabusWindow
): Promise<{ success: boolean; persistedTo: 'supabase' | 'local'; message: string }> {
  const sanitized: ActiveSyllabusWindow = {
    activeTerm: windowConfig.activeTerm || inferTermFromWeek(windowConfig.activeWeek),
    activeWeek: Math.max(1, Math.min(18, Math.round(windowConfig.activeWeek))),
    academicYear: windowConfig.academicYear || DEFAULT_SYLLABUS_WINDOW.academicYear,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOCAL_SYLLABUS_WINDOW_KEY, JSON.stringify(sanitized));
    } catch {
      // ignore
    }
  }

  try {
    const supabase = createClient();
    const { error } = await supabase.from('syllabus_settings').upsert(
      {
        id: 'default',
        active_term: sanitized.activeTerm,
        active_week: sanitized.activeWeek,
        academic_year: sanitized.academicYear,
        updated_at: sanitized.updatedAt,
      },
      { onConflict: 'id' }
    );

    if (error) {
      return {
        success: true,
        persistedTo: 'local',
        message: `Saved locally (apply Migration 27 to sync across all users: ${error.message}).`,
      };
    }

    return {
      success: true,
      persistedTo: 'supabase',
      message: `Active syllabus schedule updated to ${sanitized.activeTerm.toUpperCase()} · Week ${sanitized.activeWeek}.`,
    };
  } catch (err) {
    return {
      success: true,
      persistedTo: 'local',
      message: `Saved locally (${err instanceof Error ? err.message : 'offline'}).`,
    };
  }
}

export async function updateSyllabusTopicAlignment(
  alignment: SyllabusTopicAlignment
): Promise<{ success: boolean; message: string }> {
  const mode: RealmAccessMode = alignment.accessMode || 'auto';
  const timerMode: RealmTimerMode = alignment.timerMode || 'auto';
  const customTimerMinutes =
    timerMode === 'custom' && alignment.customTimerMinutes && alignment.customTimerMinutes > 0
      ? Math.round(alignment.customTimerMinutes)
      : null;

  saveLocalAccessMode(alignment.topicId, mode);
  saveLocalTimerConfig(alignment.topicId, timerMode, customTimerMinutes);

  try {
    const supabase = createClient();
    const basePayload = {
      topic_id: alignment.topicId,
      subject_code: alignment.subjectCode,
      clo_code: alignment.cloCode,
      clo_statement: alignment.cloStatement,
      competency_ids: alignment.competencyIds,
      term_period: alignment.termPeriod,
      week_start: alignment.weekStart,
      week_end: alignment.weekEnd,
      target_mastery_score: alignment.targetMasteryScore,
      prerequisite_topic_ids: alignment.prerequisiteTopicIds,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from('syllabus_topics')
      .upsert(
        {
          ...basePayload,
          access_mode: mode,
          timer_mode: timerMode,
          custom_timer_minutes: customTimerMinutes,
        },
        { onConflict: 'topic_id' }
      );

    if (error) {
      // Fallback if optional Migration 28/29 columns are not yet applied
      const msg = String(error.message || '');
      if (msg.includes('timer_mode') || msg.includes('custom_timer_minutes') || msg.includes('access_mode')) {
        const retry = await supabase
          .from('syllabus_topics')
          .upsert({ ...basePayload, ...(msg.includes('access_mode') ? {} : { access_mode: mode }) }, { onConflict: 'topic_id' });
        if (!retry.error) {
          return {
            success: true,
            message: `Saved ${alignment.cloCode}. Run Migration 29 in Supabase to sync custom timer overrides across all users.`,
          };
        }
      }
      return {
        success: false,
        message: `Could not update syllabus topic: ${error.message}`,
      };
    }

    return {
      success: true,
      message: `Updated ${alignment.cloCode} (${
        mode === 'open'
          ? 'Manually Open'
          : mode === 'locked'
            ? 'Locked (Not Yet Opened)'
            : mode === 'closed'
              ? 'Closed (Ended / Ruined)'
              : 'Auto by Week'
      } · Timer: ${timerMode === 'custom' && customTimerMinutes ? `${customTimerMinutes} min` : timerMode === 'off' ? 'Off' : 'Auto'}).`,
    };
  } catch (err) {
    return {
      success: false,
      message: err instanceof Error ? err.message : 'Unable to update syllabus topic.',
    };
  }
}

/**
 * Resolves a quest's aligned canonical topic ID either from its explicit metadata
 * (`quest.topic_id` or `interactive_data`) or by matching subject + keyword heuristics.
 */
export function resolveQuestTopicId(quest: Quest, subjectCode?: string): string | null {
  if (quest.topic_id && CANONICAL_TOPICS.some((t) => t.id === quest.topic_id)) {
    return quest.topic_id;
  }

  const interactiveTopicId = (quest.interactive_data as any)?.syllabus_topic_id;
  if (interactiveTopicId && CANONICAL_TOPICS.some((t) => t.id === interactiveTopicId)) {
    return interactiveTopicId;
  }

  const normalizedCode = (subjectCode || (quest as any).subject_code || quest.subject?.code || '').toUpperCase();
  const haystack = `${quest.title || ''} ${quest.description || ''}`.toLowerCase();

  const keywordMap: Array<{ topicId: string; subject: string; keywords: string[] }> = [
    { topicId: 'cp1_variables', subject: 'CP1', keywords: ['variable', 'data type', 'expression', 'operator', 'calculator', 'int', 'float'] },
    { topicId: 'cp1_conditionals', subject: 'CP1', keywords: ['if', 'else', 'switch', 'branch', 'conditional', 'decision'] },
    { topicId: 'cp1_loops', subject: 'CP1', keywords: ['loop', 'for ', 'while', 'iteration', 'repeat'] },
    { topicId: 'cp1_functions', subject: 'CP1', keywords: ['function', 'parameter', 'scope', 'modular', 'return'] },
    { topicId: 'cp1_arrays', subject: 'CP1', keywords: ['array', 'matrix', 'index', 'element'] },
    { topicId: 'ds_pointers', subject: 'DS', keywords: ['pointer', 'malloc', 'memory', 'dereference', 'heap'] },
    { topicId: 'ds_linked_lists', subject: 'DS', keywords: ['linked list', 'node', 'singly', 'doubly'] },
    { topicId: 'ds_stacks_queues', subject: 'DS', keywords: ['stack', 'queue', 'lifo', 'fifo', 'push', 'pop'] },
    { topicId: 'ds_trees', subject: 'DS', keywords: ['tree', 'bst', 'binary search', 'in-order', 'traversal'] },
    { topicId: 'ds_sorting_complexity', subject: 'DS', keywords: ['sort', 'big-o', 'complexity', 'quicksort', 'mergesort', 'bubble'] },
    { topicId: 'dbm_relational', subject: 'DBM', keywords: ['relational', 'primary key', 'foreign key', 'erd', 'entity', 'schema'] },
    { topicId: 'dbm_normalization', subject: 'DBM', keywords: ['normal', '1nf', '2nf', '3nf', 'anomal', 'functional depend'] },
    { topicId: 'dbm_sql_basics', subject: 'DBM', keywords: ['ddl', 'dml', 'create table', 'select', 'insert', 'update', 'delete'] },
    { topicId: 'dbm_sql_joins', subject: 'DBM', keywords: ['join', 'group by', 'having', 'aggregat', 'subquery'] },
    { topicId: 'dbm_transactions', subject: 'DBM', keywords: ['acid', 'transaction', 'commit', 'rollback', 'index', 'concurrency'] },
  ];

  const match = keywordMap.find(
    (entry) =>
      (!normalizedCode || entry.subject === normalizedCode) &&
      entry.keywords.some((kw) => haystack.includes(kw))
  );

  if (match) return match.topicId;

  // Fallback to first topic of the matching subject if subject is known
  const firstInSubject = CANONICAL_TOPICS.find((t) => t.subject_code === normalizedCode);
  return firstInSubject ? firstInSubject.id : null;
}

/**
 * Extracts normalized academic percentage scores per canonical topic from graded submissions.
 */
export function extractAcademicTopicScores(
  submissions: ExtendedSubmission[],
  quests: Quest[]
): TopicAcademicScore[] {
  const questMap = new Map<string, Quest>();
  quests.forEach((q) => questMap.set(q.id, q));

  const scores: TopicAcademicScore[] = [];
  for (const sub of submissions) {
    if (sub.status !== 'graded' && sub.status !== 'approved') continue;
    if (typeof sub.score !== 'number') continue;
    const quest = questMap.get(sub.quest_id);
    if (!quest) continue;

    // Exclude test/demo quests consistent with admin audit safeguards
    if (/\b(test|testing|demo|sample)\b/i.test(quest.title || '')) continue;

    const topicId = resolveQuestTopicId(quest, (sub as any).subject_code);
    if (!topicId) continue;

    const maxScore = Math.max(1, Number(quest.max_score) || 100);
    const percentage = Math.max(0, Math.min(100, Math.round((sub.score / maxScore) * 100)));
    scores.push({ topicId, percentage });
  }
  return scores;
}

export type QuestScheduleState = 'open' | 'locked' | 'closed';

export interface EvaluatedQuestSlot {
  quest: Quest;
  topicId: string | null;
  alignment: SyllabusTopicAlignment | null;
  weekNumber: number; // 1-18 designated slot
  accessState: QuestScheduleState;
  statusReason: string | null;
}

/**
 * Assigns every quest a steady, deterministic Syllabus Week slot (1-18) following
 * "1 quest = 1 week" logic:
 * - Uses explicit `interactive_data.syllabus_week` if set by the professor.
 * - Otherwise assigns sequential week slots within its aligned topic's week range
 *   sorted stably by order_index and created_at.
 * Then evaluates access synced with the professor's Realm Controls (Auto / Open / Lock / Close)
 * and the active syllabus week.
 */
export function evaluateWeeklyQuestSlots(params: {
  quests: Quest[];
  alignments: SyllabusTopicAlignment[];
  syllabusWindow: ActiveSyllabusWindow;
  getSubjectCode?: (quest: Quest) => string | undefined;
}): EvaluatedQuestSlot[] {
  const { quests, alignments, syllabusWindow, getSubjectCode } = params;
  const activeWeek = Math.max(1, Math.min(18, Math.round(syllabusWindow.activeWeek || 1)));

  // Stable chronological sort before auto-assigning fallback week numbers
  const stablyOrdered = [...quests].sort((a, b) => {
    const orderDiff = (Number(a.order_index) || 0) - (Number(b.order_index) || 0);
    if (orderDiff !== 0) return orderDiff;
    return String(a.created_at || '').localeCompare(String(b.created_at || ''));
  });

  // Track how many auto-slotted quests have been placed per topic so each gets its own week (1 quest = 1 week)
  const topicAutoCounter = new Map<string, number>();

  const slots: EvaluatedQuestSlot[] = stablyOrdered.map((quest, globalIndex) => {
    const subjectCode = getSubjectCode ? getSubjectCode(quest) : (quest as any).subject_code;
    const topicId = resolveQuestTopicId(quest, subjectCode);
    const alignment = topicId
      ? alignments.find((a) => a.topicId === topicId) || null
      : null;

    const explicitWeek = Number((quest.interactive_data as any)?.syllabus_week);
    let weekNumber: number;
    if (Number.isFinite(explicitWeek) && explicitWeek >= 1 && explicitWeek <= 18) {
      weekNumber = Math.round(explicitWeek);
    } else if (alignment) {
      const offset = topicAutoCounter.get(alignment.topicId) || 0;
      topicAutoCounter.set(alignment.topicId, offset + 1);
      weekNumber = Math.min(18, alignment.weekStart + offset);
    } else {
      weekNumber = Math.min(18, globalIndex + 1);
    }

    // Sync directly with Professor's Realm Control (Auto / Open / Lock / Close)
    let accessState: QuestScheduleState = 'open';
    let statusReason: string | null = null;

    if (alignment) {
      const realmAccess = evaluateRealmAccess(alignment, syllabusWindow);
      if (realmAccess.accessMode === 'closed') {
        accessState = 'closed';
        statusReason = realmAccess.lockReason || 'Realm closed by professor — period ended.';
      } else if (realmAccess.accessMode === 'locked') {
        accessState = 'locked';
        statusReason = realmAccess.lockReason || 'Locked by professor — not yet opened.';
      } else if (realmAccess.accessMode === 'open') {
        // Professor explicitly opened this realm -> its quests are open
        accessState = 'open';
        statusReason = null;
      } else {
        // Auto mode: must have realm open AND this quest's specific week reached
        if (!realmAccess.isOpen || weekNumber > activeWeek) {
          accessState = 'locked';
          statusReason = `Locked until Week ${weekNumber} (${alignment.termPeriod.toUpperCase()}). Currently Week ${activeWeek}.`;
        } else {
          accessState = 'open';
          statusReason = null;
        }
      }
    } else if (weekNumber > activeWeek) {
      accessState = 'locked';
      statusReason = `Locked until Week ${weekNumber}. Currently Week ${activeWeek}.`;
    }

    return {
      quest,
      topicId,
      alignment,
      weekNumber,
      accessState,
      statusReason,
    };
  });

  // Always keep steady chronological Week 1 -> Week 18 order
  return slots.sort((a, b) => {
    if (a.weekNumber !== b.weekNumber) return a.weekNumber - b.weekNumber;
    const orderDiff = (Number(a.quest.order_index) || 0) - (Number(b.quest.order_index) || 0);
    if (orderDiff !== 0) return orderDiff;
    return String(a.quest.created_at || '').localeCompare(String(b.quest.created_at || ''));
  });
}
