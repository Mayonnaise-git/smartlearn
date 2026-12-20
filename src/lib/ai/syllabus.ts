/**
 * PLMun CITCS Program Competencies & Syllabus Alignment Registry
 * Aligns CP1, DS, and DBM canonical topics to CHED/PLMun CITCS Program Outcomes (POs),
 * Course Learning Outcomes (CLOs), and Prelim / Midterm / Finals syllabus weeks.
 */

export type SyllabusTermPeriod = 'prelim' | 'midterm' | 'finals';

/**
 * Controls whether a syllabus topic's Adventure Realm and aligned assessments are open to students:
 * - 'auto': Follows the active syllabus week (Open once activeWeek >= weekStart; Locked for future weeks)
 * - 'open': Manually opened by professor/admin regardless of active week
 * - 'locked': Manually locked/held back (not yet opened — chained intact gate; safe to revert an accidental open)
 * - 'closed': Manually closed/ended after coverage (destroyed ruins reclaimed by nature)
 */
export type RealmAccessMode = 'auto' | 'open' | 'locked' | 'closed';

/**
 * Whole-realm timer mode configured in Syllabus & AI:
 * - 'auto': Automatically synced to difficulty (Easy = 8m, Intermediate = 12m, Advanced = 15m)
 * - 'custom': Professor-defined whole-realm countdown in minutes
 * - 'off': Untimed practice
 */
export type RealmTimerMode = 'auto' | 'custom' | 'off';

export interface ProgramCompetency {
  id: string;
  code: string;
  title: string;
  description: string;
  program: 'BSCS / BSIT (CITCS)';
}

export interface SyllabusTopicAlignment {
  topicId: string;
  subjectCode: 'CP1' | 'DS' | 'DBM';
  cloCode: string;
  cloStatement: string;
  competencyIds: string[];
  termPeriod: SyllabusTermPeriod;
  weekStart: number;
  weekEnd: number;
  targetMasteryScore: number; // Percentage 0-100
  prerequisiteTopicIds: string[];
  accessMode?: RealmAccessMode;
  timerMode?: RealmTimerMode;
  customTimerMinutes?: number | null;
}

export interface ActiveSyllabusWindow {
  activeTerm: SyllabusTermPeriod;
  activeWeek: number;
  academicYear?: string;
  updatedAt?: string;
}

export const DEFAULT_SYLLABUS_WINDOW: ActiveSyllabusWindow = {
  activeTerm: 'prelim',
  activeWeek: 4,
  academicYear: '2026-2027',
};

export const TERM_PERIOD_LABELS: Record<SyllabusTermPeriod, { label: string; weeks: string }> = {
  prelim: { label: 'Prelim Period', weeks: 'Weeks 1–6' },
  midterm: { label: 'Midterm Period', weeks: 'Weeks 7–12' },
  finals: { label: 'Finals Period', weeks: 'Weeks 13–18' },
};

export const PROGRAM_COMPETENCIES: ProgramCompetency[] = [
  {
    id: 'PO1',
    code: 'PO1',
    title: 'Computing Fundamentals & Logic',
    description:
      'Apply foundational programming logic, data types, control flow, and computational reasoning to solve structured computing problems.',
    program: 'BSCS / BSIT (CITCS)',
  },
  {
    id: 'PO2',
    code: 'PO2',
    title: 'Modular Software Construction',
    description:
      'Design, implement, and verify modular, reusable code components using functions, scope discipline, and structured iteration.',
    program: 'BSCS / BSIT (CITCS)',
  },
  {
    id: 'PO3',
    code: 'PO3',
    title: 'Structured Data & Memory Handling',
    description:
      'Organize and manipulate linear and multidimensional arrays safely within memory bounds for structured problem solving.',
    program: 'BSCS / BSIT (CITCS)',
  },
];

export const CANONICAL_SYLLABUS_ALIGNMENTS: SyllabusTopicAlignment[] = [
  // ── Computer Programming 1 (CP1) ───────────────────────────────────────────
  {
    topicId: 'cp1_variables',
    subjectCode: 'CP1',
    cloCode: 'CP1-CLO1',
    cloStatement: 'Declare appropriate primitive data types and evaluate arithmetic/logical expressions accurately.',
    competencyIds: ['PO1'],
    termPeriod: 'prelim',
    weekStart: 1,
    weekEnd: 3,
    targetMasteryScore: 75,
    prerequisiteTopicIds: [],
  },
  {
    topicId: 'cp1_conditionals',
    subjectCode: 'CP1',
    cloCode: 'CP1-CLO2',
    cloStatement: 'Construct branching decision structures (if-else, nested conditionals, switch) to control program flow.',
    competencyIds: ['PO1'],
    termPeriod: 'prelim',
    weekStart: 4,
    weekEnd: 6,
    targetMasteryScore: 75,
    prerequisiteTopicIds: ['cp1_variables'],
  },
  {
    topicId: 'cp1_loops',
    subjectCode: 'CP1',
    cloCode: 'CP1-CLO3',
    cloStatement: 'Implement definite and indefinite iteration constructs while preventing off-by-one and infinite loop defects.',
    competencyIds: ['PO1', 'PO2'],
    termPeriod: 'midterm',
    weekStart: 7,
    weekEnd: 10,
    targetMasteryScore: 75,
    prerequisiteTopicIds: ['cp1_conditionals'],
  },
  {
    topicId: 'cp1_functions',
    subjectCode: 'CP1',
    cloCode: 'CP1-CLO4',
    cloStatement: 'Decompose problems into modular functions using proper parameter passing, scope rules, and return values.',
    competencyIds: ['PO2'],
    termPeriod: 'midterm',
    weekStart: 11,
    weekEnd: 12,
    targetMasteryScore: 75,
    prerequisiteTopicIds: ['cp1_loops'],
  },
  {
    topicId: 'cp1_arrays',
    subjectCode: 'CP1',
    cloCode: 'CP1-CLO5',
    cloStatement: 'Manipulate single- and multi-dimensional arrays safely within memory bounds for structured data storage.',
    competencyIds: ['PO2', 'PO3'],
    termPeriod: 'finals',
    weekStart: 13,
    weekEnd: 18,
    targetMasteryScore: 75,
    prerequisiteTopicIds: ['cp1_functions'],
  },
];

export function getSyllabusAlignmentForTopic(
  topicId: string,
  alignments: SyllabusTopicAlignment[] = CANONICAL_SYLLABUS_ALIGNMENTS
): SyllabusTopicAlignment | undefined {
  return alignments.find((item) => item.topicId === topicId);
}

export function getCompetencyById(
  id: string,
  competencies: ProgramCompetency[] = PROGRAM_COMPETENCIES
): ProgramCompetency | undefined {
  return competencies.find((item) => item.id === id || item.code === id);
}

export function getTermOrder(term: SyllabusTermPeriod): number {
  return term === 'prelim' ? 1 : term === 'midterm' ? 2 : 3;
}

export function inferTermFromWeek(week: number): SyllabusTermPeriod {
  if (week <= 6) return 'prelim';
  if (week <= 12) return 'midterm';
  return 'finals';
}

export function evaluateRealmAccess(
  alignment: SyllabusTopicAlignment,
  window: ActiveSyllabusWindow
): { isOpen: boolean; accessMode: RealmAccessMode; lockReason: string | null } {
  const mode: RealmAccessMode = alignment.accessMode || 'auto';
  if (mode === 'open') {
    return { isOpen: true, accessMode: 'open', lockReason: null };
  }
  if (mode === 'locked') {
    return {
      isOpen: false,
      accessMode: 'locked',
      lockReason: 'Locked by your professor — this realm has not been opened yet.',
    };
  }
  if (mode === 'closed') {
    return {
      isOpen: false,
      accessMode: 'closed',
      lockReason: 'Closed by your professor — this realm period has ended.',
    };
  }
  const activeWeek = Math.max(1, Math.min(18, Math.round(window.activeWeek || 1)));
  if (activeWeek < alignment.weekStart) {
    return {
      isOpen: false,
      accessMode: 'auto',
      lockReason: `Locked until Week ${alignment.weekStart} (${alignment.termPeriod.toUpperCase()}). Currently Week ${activeWeek}.`,
    };
  }
  return { isOpen: true, accessMode: 'auto', lockReason: null };
}

/**
 * Resolves the whole-realm countdown timer in seconds based on the syllabus timer setting
 * and selected difficulty tier. Returns `null` when untimed (`timerMode === 'off'`).
 */
export function resolveRealmTimerSeconds(
  alignment: SyllabusTopicAlignment | undefined,
  tier: 'easy' | 'intermediate' | 'advanced'
): number | null {
  const mode: RealmTimerMode = alignment?.timerMode || 'auto';
  if (mode === 'off') return null;
  if (mode === 'custom' && alignment?.customTimerMinutes && alignment.customTimerMinutes > 0) {
    return Math.round(alignment.customTimerMinutes * 60);
  }
  // Auto-synced to syllabus difficulty tier
  if (tier === 'easy') return 8 * 60; // 8 minutes for 10 encounters
  if (tier === 'intermediate') return 12 * 60; // 12 minutes for 15 encounters
  return 15 * 60; // 15 minutes for 20 encounters
}
