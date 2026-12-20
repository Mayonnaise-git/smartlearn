/**
 * PLMun CITCS Program Competencies & Syllabus Alignment Registry
 * Aligns CP1, DS, and DBM canonical topics to CHED/PLMun CITCS Program Outcomes (POs),
 * Course Learning Outcomes (CLOs), and Prelim / Midterm / Finals syllabus weeks.
 */

export type SyllabusTermPeriod = 'prelim' | 'midterm' | 'finals';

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
      'Design, implement, and verify modular, reusable code components using functions, scope discipline, and structured memory collections.',
    program: 'BSCS / BSIT (CITCS)',
  },
  {
    id: 'PO3',
    code: 'PO3',
    title: 'Algorithmic & Data Structure Analysis',
    description:
      'Select, implement, and evaluate linear and hierarchical data structures and algorithms with sound time-space complexity analysis.',
    program: 'BSCS / BSIT (CITCS)',
  },
  {
    id: 'PO4',
    code: 'PO4',
    title: 'Relational Data Modeling & Querying',
    description:
      'Model normalized relational database schemas and formulate accurate DDL/DML and multi-table SQL queries for information retrieval.',
    program: 'BSCS / BSIT (CITCS)',
  },
  {
    id: 'PO5',
    code: 'PO5',
    title: 'Data Integrity, Reliability & Optimization',
    description:
      'Ensure transactional integrity (ACID), safe memory/pointer operations, and optimized query/algorithmic performance in computing systems.',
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

  // ── Data Structures & Algorithms (DS) ──────────────────────────────────────
  {
    topicId: 'ds_pointers',
    subjectCode: 'DS',
    cloCode: 'DS-CLO1',
    cloStatement: 'Manage memory addresses, dereferencing, and dynamic heap allocation safely without memory leaks.',
    competencyIds: ['PO3', 'PO5'],
    termPeriod: 'prelim',
    weekStart: 1,
    weekEnd: 3,
    targetMasteryScore: 75,
    prerequisiteTopicIds: [],
  },
  {
    topicId: 'ds_linked_lists',
    subjectCode: 'DS',
    cloCode: 'DS-CLO2',
    cloStatement: 'Construct and traverse singly and doubly linked lists using pointer manipulation.',
    competencyIds: ['PO3'],
    termPeriod: 'prelim',
    weekStart: 4,
    weekEnd: 6,
    targetMasteryScore: 75,
    prerequisiteTopicIds: ['ds_pointers'],
  },
  {
    topicId: 'ds_stacks_queues',
    subjectCode: 'DS',
    cloCode: 'DS-CLO3',
    cloStatement: 'Apply LIFO stack and FIFO queue abstract data types to real-world buffering and evaluation tasks.',
    competencyIds: ['PO2', 'PO3'],
    termPeriod: 'midterm',
    weekStart: 7,
    weekEnd: 10,
    targetMasteryScore: 75,
    prerequisiteTopicIds: ['ds_linked_lists'],
  },
  {
    topicId: 'ds_trees',
    subjectCode: 'DS',
    cloCode: 'DS-CLO4',
    cloStatement: 'Implement Binary Search Trees and perform In-order, Pre-order, and Post-order recursive traversals.',
    competencyIds: ['PO3'],
    termPeriod: 'midterm',
    weekStart: 11,
    weekEnd: 12,
    targetMasteryScore: 75,
    prerequisiteTopicIds: ['ds_stacks_queues'],
  },
  {
    topicId: 'ds_sorting_complexity',
    subjectCode: 'DS',
    cloCode: 'DS-CLO5',
    cloStatement: 'Analyze algorithm efficiency using Big-O notation and select appropriate sorting strategies.',
    competencyIds: ['PO3', 'PO5'],
    termPeriod: 'finals',
    weekStart: 13,
    weekEnd: 18,
    targetMasteryScore: 75,
    prerequisiteTopicIds: ['ds_trees'],
  },

  // ── Database Management Systems (DBM) ──────────────────────────────────────
  {
    topicId: 'dbm_relational',
    subjectCode: 'DBM',
    cloCode: 'DBM-CLO1',
    cloStatement: 'Design relational schemas with valid primary keys, foreign keys, and referential cardinality constraints.',
    competencyIds: ['PO4'],
    termPeriod: 'prelim',
    weekStart: 1,
    weekEnd: 3,
    targetMasteryScore: 75,
    prerequisiteTopicIds: [],
  },
  {
    topicId: 'dbm_normalization',
    subjectCode: 'DBM',
    cloCode: 'DBM-CLO2',
    cloStatement: 'Normalize relational tables through 1NF, 2NF, and 3NF to eliminate data redundancy and update anomalies.',
    competencyIds: ['PO4', 'PO5'],
    termPeriod: 'prelim',
    weekStart: 4,
    weekEnd: 6,
    targetMasteryScore: 75,
    prerequisiteTopicIds: ['dbm_relational'],
  },
  {
    topicId: 'dbm_sql_basics',
    subjectCode: 'DBM',
    cloCode: 'DBM-CLO3',
    cloStatement: 'Write accurate SQL DDL and DML statements to define schemas and manipulate relational records.',
    competencyIds: ['PO4'],
    termPeriod: 'midterm',
    weekStart: 7,
    weekEnd: 10,
    targetMasteryScore: 75,
    prerequisiteTopicIds: ['dbm_normalization'],
  },
  {
    topicId: 'dbm_sql_joins',
    subjectCode: 'DBM',
    cloCode: 'DBM-CLO4',
    cloStatement: 'Combine multi-table datasets using INNER/OUTER JOINs, GROUP BY aggregations, and HAVING filters.',
    competencyIds: ['PO4'],
    termPeriod: 'midterm',
    weekStart: 11,
    weekEnd: 12,
    targetMasteryScore: 75,
    prerequisiteTopicIds: ['dbm_sql_basics'],
  },
  {
    topicId: 'dbm_transactions',
    subjectCode: 'DBM',
    cloCode: 'DBM-CLO5',
    cloStatement: 'Enforce ACID transactional guarantees and apply indexing strategies for reliable database performance.',
    competencyIds: ['PO4', 'PO5'],
    termPeriod: 'finals',
    weekStart: 13,
    weekEnd: 18,
    targetMasteryScore: 75,
    prerequisiteTopicIds: ['dbm_sql_joins'],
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
