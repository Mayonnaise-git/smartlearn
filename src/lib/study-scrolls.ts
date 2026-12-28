import { createClient } from '@/lib/supabase/client';

export type StudyMaterialType = 'notes' | 'slides' | 'link' | 'video' | 'handout';
export type StudyTermPeriod = 'prelim' | 'midterm' | 'finals';

export interface StudyScrollMaterial {
  id: string;
  subjectCode: string;
  topicId: string;
  title: string;
  materialType: StudyMaterialType;
  content: string;
  codeSnippet?: string | null;
  attachmentUrl?: string | null;
  attachmentLabel?: string | null;
  isPublished: boolean;
  releaseWeek: number | null;
  isAdvanceStudy: boolean;
  isHeld: boolean;
  authorId?: string | null;
  authorName: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudyScrollScheduleConfig {
  autoReleaseEnabled: boolean;
  /** 0 = Sunday (default), 1 = Monday, ..., 6 = Saturday */
  releaseDayOfWeek: number;
  /** 24-hour HH:mm string, default '17:00' (5:00 PM) */
  releaseTime: string;
  /** ISO YYYY-MM-DD date of Week 1 Monday (used to compute exact Sunday 5:00 PM dates) */
  semesterStartDate: string;
}

export interface CoreStudyScrollReference {
  topicId: string;
  realmTitle: string;
  cloCode: string;
  summary: string;
  keyPoints: string[];
  codeExample: {
    language: string;
    caption: string;
    code: string;
  };
  commonPitfalls: string[];
}

export const DAY_OF_WEEK_LABELS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const STUDY_TERM_META: Record<
  StudyTermPeriod,
  { label: string; shortLabel: string; weekRange: string; weeks: [number, number] }
> = {
  prelim: {
    label: 'Prelims',
    shortLabel: 'Prelims (W1–6)',
    weekRange: 'Weeks 1–6',
    weeks: [1, 6],
  },
  midterm: {
    label: 'Midterms',
    shortLabel: 'Midterms (W7–12)',
    weekRange: 'Weeks 7–12',
    weeks: [7, 12],
  },
  finals: {
    label: 'Finals',
    shortLabel: 'Finals (W13–18)',
    weekRange: 'Weeks 13–18',
    weeks: [13, 18],
  },
};

export function inferStudyTermFromWeek(week: number | null | undefined): StudyTermPeriod {
  if (!week || week <= 6) return 'prelim';
  if (week <= 12) return 'midterm';
  return 'finals';
}

export function inferDefaultWeekForTopic(topicId: string): number {
  switch (topicId) {
    case 'cp1_variables':
      return 1;
    case 'cp1_conditionals':
      return 4;
    case 'cp1_loops':
      return 7;
    case 'cp1_functions':
      return 10;
    case 'cp1_arrays':
      return 14;
    default:
      return 1;
  }
}

export const STUDY_MATERIAL_TYPE_META: Record<
  StudyMaterialType,
  { label: string; badgeClass: string }
> = {
  notes: {
    label: 'Lecture Notes',
    badgeClass: 'border-amber-500/60 bg-amber-950/70 text-amber-200',
  },
  slides: {
    label: 'Slides / PDF',
    badgeClass: 'border-sky-500/60 bg-sky-950/70 text-sky-200',
  },
  video: {
    label: 'Video Guide',
    badgeClass: 'border-rose-500/60 bg-rose-950/70 text-rose-200',
  },
  link: {
    label: 'Reference Link',
    badgeClass: 'border-purple-500/60 bg-purple-950/70 text-purple-200',
  },
  handout: {
    label: 'Lab Handout',
    badgeClass: 'border-emerald-500/60 bg-emerald-950/70 text-emerald-200',
  },
};

export const CORE_STUDY_SCROLLS: Record<string, CoreStudyScrollReference> = {
  cp1_variables: {
    topicId: 'cp1_variables',
    realmTitle: 'Syntax Valley',
    cloCode: 'CLO1',
    summary:
      'Variables are named memory containers that store typed data. Choosing the right primitive type and valid identifier prevents overflow, truncation, and syntax errors.',
    keyPoints: [
      'int stores whole numbers (e.g., 42, -7); double stores floating-point decimals (e.g., 3.14).',
      'char holds a single character in single quotes (\'A\'); string holds text in double quotes ("Hello").',
      'bool holds only true or false; const locks a variable so its value cannot be reassigned.',
      'Identifiers must start with a letter or underscore (_) and cannot contain spaces or reserved keywords.',
    ],
    codeExample: {
      language: 'C++',
      caption: 'Declaring typed variables, constants, and reading input',
      code: `#include <iostream>
#include <string>
using namespace std;

int main() {
    const double PASSING_GRADE = 75.0;
    string studentName = "Ari";
    int score = 88;
    bool passed = score >= PASSING_GRADE;

    cout << studentName << " passed: " << boolalpha << passed << endl;
    return 0;
}`,
    },
    commonPitfalls: [
      'Integer division truncates decimals: 5 / 2 produces 2, not 2.5 (use 5.0 / 2).',
      'Using = (assignment) instead of == (equality comparison) inside conditions.',
      'Forgetting semicolons (;) at the end of declarations and statements.',
    ],
  },
  cp1_conditionals: {
    topicId: 'cp1_conditionals',
    realmTitle: 'Logic Gate Keep',
    cloCode: 'CLO2',
    summary:
      'Control structures direct program flow down different branches depending on boolean expressions using if, else if, else, logical operators, and switch statements.',
    keyPoints: [
      'Logical AND (&&) requires BOTH conditions to be true; Logical OR (||) requires at least ONE to be true.',
      'Logical NOT (!) flips true to false and false to true.',
      'In an if / else if / else chain, ONLY the first matching branch executes.',
      'Use switch for clean multi-way branching on discrete int or char values, and include break; to prevent fall-through.',
    ],
    codeExample: {
      language: 'C++',
      caption: 'Multi-branch grading logic with compound conditions',
      code: `int score = 84;
bool submittedOnTime = true;

if (score >= 90 && submittedOnTime) {
    cout << "High Mastery" << endl;
} else if (score >= 75) {
    cout << "Progressing Well" << endl;
} else {
    cout << "Needs Review" << endl;
}`,
    },
    commonPitfalls: [
      'Using > instead of >= (or < instead of <=) on boundary values and accidentally blocking valid cases.',
      'Forgetting break; inside a switch case causes accidental fall-through into the next case.',
      'Checking broader conditions before narrower ones (e.g., checking score >= 75 before score >= 90).',
    ],
  },
  cp1_loops: {
    topicId: 'cp1_loops',
    realmTitle: 'Looping Labyrinth',
    cloCode: 'CLO3',
    summary:
      'Loops repeat a block of code cleanly until a stopping condition is met. Mastering initialization, condition, and update prevents off-by-one bugs and infinite loops.',
    keyPoints: [
      'for loops are ideal when the number of iterations is known (init; condition; update).',
      'while loops check the condition BEFORE entering the body (may run 0 times).',
      'do-while loops execute the body AT LEAST ONCE before checking the condition.',
      'break exits the nearest loop immediately; continue skips the rest of the current iteration.',
    ],
    codeExample: {
      language: 'C++',
      caption: 'Summing even numbers with a for loop and tracing iterations',
      code: `int sum = 0;
for (int i = 2; i <= 10; i += 2) {
    sum += i; // Runs for i = 2, 4, 6, 8, 10
}
cout << "Total: " << sum << endl; // Outputs 30`,
    },
    commonPitfalls: [
      'Forgetting to update the loop counter inside a while loop causes an infinite loop.',
      'Off-by-one errors: confusing < n (runs 0..n-1) with <= n (runs 0..n).',
      'Resetting an accumulator (like sum = 0) INSIDE the loop instead of before it.',
    ],
  },
  cp1_functions: {
    topicId: 'cp1_functions',
    realmTitle: 'Function Forge',
    cloCode: 'CLO4',
    summary:
      'Functions break complex programs into reusable, modular blocks with clear inputs (parameters), isolated local scope, and well-defined return values.',
    keyPoints: [
      'A function signature defines its return type, name, and parameter list (e.g., int add(int a, int b)).',
      'void functions perform an action without returning a value.',
      'Pass-by-value copies the argument; pass-by-reference (&) allows the function to modify the caller\'s variable.',
      'Local variables exist only inside the block {} where they are declared.',
    ],
    codeExample: {
      language: 'C++',
      caption: 'Modular helper function with parameters and return value',
      code: `double computeAverage(int total, int count) {
    if (count == 0) return 0.0;
    return static_cast<double>(total) / count;
}

int main() {
    double avg = computeAverage(255, 3);
    cout << "Average: " << avg << endl; // 85
}`,
    },
    commonPitfalls: [
      'Forgetting a return statement on a non-void function causes undefined behavior.',
      'Expecting a pass-by-value parameter to change the original variable in main().',
      'Calling a function before declaring its prototype above main().',
    ],
  },
  cp1_arrays: {
    topicId: 'cp1_arrays',
    realmTitle: 'Array Apothecary',
    cloCode: 'CLO5',
    summary:
      'Arrays store a fixed-size sequence of elements of the same type in contiguous memory blocks, accessed in O(1) time via zero-based indices [0] through [n - 1].',
    keyPoints: [
      'Array indexing always starts at 0: the first element is arr[0] and the last element is arr[size - 1].',
      'Pair arrays with for loops (for (int i = 0; i < size; i++)) to traverse, search, or compute totals.',
      'All elements in a C++ array share the exact same data type.',
      '2D arrays (matrix[row][col]) model grids and tables using nested loops.',
    ],
    codeExample: {
      language: 'C++',
      caption: 'Traversing an indexed array to find the highest score',
      code: `int scores[4] = {78, 92, 85, 89};
int highest = scores[0];

for (int i = 1; i < 4; i++) {
    if (scores[i] > highest) {
        highest = scores[i];
    }
}
cout << "Highest: " << highest << endl; // 92`,
    },
    commonPitfalls: [
      'Accessing arr[size] goes out of bounds (valid indices stop at size - 1).',
      'Initializing max/min to 0 instead of arr[0] fails when all array values are negative.',
      'Confusing the index i with the stored element value arr[i].',
    ],
  },
};

const LOCAL_STORAGE_KEY = 'smartlearn_study_scroll_materials_v1';
const SCHEDULE_STORAGE_KEY = 'smartlearn_study_scroll_schedule_v1';
const READ_STORAGE_PREFIX = 'smartlearn_study_scroll_reads_v1_';

function getMondayOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function getDefaultStudyScrollSchedule(activeWeek = 4): StudyScrollScheduleConfig {
  const monday = getMondayOfWeek(new Date());
  monday.setDate(monday.getDate() - Math.max(0, activeWeek - 1) * 7);
  return {
    autoReleaseEnabled: true,
    releaseDayOfWeek: 0, // Sunday
    releaseTime: '17:00', // 5:00 PM
    semesterStartDate: monday.toISOString().slice(0, 10),
  };
}

export function loadStudyScrollSchedule(activeWeek = 4): StudyScrollScheduleConfig {
  const fallback = getDefaultStudyScrollSchedule(activeWeek);
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(SCHEDULE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StudyScrollScheduleConfig>;
    return {
      autoReleaseEnabled: parsed.autoReleaseEnabled ?? fallback.autoReleaseEnabled,
      releaseDayOfWeek:
        typeof parsed.releaseDayOfWeek === 'number'
          ? parsed.releaseDayOfWeek
          : fallback.releaseDayOfWeek,
      releaseTime: parsed.releaseTime || fallback.releaseTime,
      semesterStartDate: parsed.semesterStartDate || fallback.semesterStartDate,
    };
  } catch {
    return fallback;
  }
}

export function saveStudyScrollSchedule(config: StudyScrollScheduleConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatTime12h(time24: string): string {
  const [hStr, mStr] = (time24 || '17:00').split(':');
  const h = Number(hStr);
  const m = Number(mStr || 0);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

/**
 * Computes the exact scheduled auto-release Date for a given syllabus week.
 * Anchored to the active syllabus week so `activeWeek + 1` always lands on the
 * upcoming release day (default: next Sunday at 5:00 PM before Monday class).
 */
export function getScheduledReleaseDate(
  week: number,
  schedule: StudyScrollScheduleConfig,
  activeWeek?: number
): Date {
  const baseMonday =
    typeof activeWeek === 'number'
      ? (() => {
          const m = getMondayOfWeek(new Date());
          m.setDate(m.getDate() - Math.max(0, activeWeek - 1) * 7);
          return m;
        })()
      : (() => {
          const start = new Date(`${schedule.semesterStartDate}T00:00:00`);
          return Number.isNaN(start.getTime()) ? getMondayOfWeek(new Date()) : getMondayOfWeek(start);
        })();

  const weekMonday = new Date(baseMonday);
  weekMonday.setDate(baseMonday.getDate() + (Math.max(1, week) - 1) * 7);

  // Sunday (0) = 1 day BEFORE Monday; Monday (1) = +0; Tuesday (2) = +1; ... Saturday (6) = +5
  const dayOffset = schedule.releaseDayOfWeek === 0 ? -1 : schedule.releaseDayOfWeek - 1;
  const releaseDate = new Date(weekMonday);
  releaseDate.setDate(weekMonday.getDate() + dayOffset);

  const [hStr, mStr] = (schedule.releaseTime || '17:00').split(':');
  releaseDate.setHours(Number(hStr) || 17, Number(mStr) || 0, 0, 0);
  return releaseDate;
}

export function formatScheduledReleaseLabel(
  week: number,
  schedule: StudyScrollScheduleConfig,
  activeWeek?: number
): string {
  const d = getScheduledReleaseDate(week, schedule, activeWeek);
  const dayShort = DAY_OF_WEEK_LABELS[schedule.releaseDayOfWeek]?.slice(0, 3) || 'Sun';
  const datePart = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${dayShort}, ${datePart} · ${formatTime12h(schedule.releaseTime)}`;
}

export function extractReleaseWeek(title: string): number | null {
  const match = title.match(/\bWeek\s+(\d+)\b/i);
  return match ? Number(match[1]) : null;
}

export function resolveScrollWeek(item: Pick<StudyScrollMaterial, 'releaseWeek' | 'title' | 'topicId'>): number {
  if (typeof item.releaseWeek === 'number' && item.releaseWeek >= 1 && item.releaseWeek <= 18) {
    return item.releaseWeek;
  }
  const fromTitle = extractReleaseWeek(item.title);
  if (fromTitle && fromTitle >= 1 && fromTitle <= 18) return fromTitle;
  return inferDefaultWeekForTopic(item.topicId);
}

/**
 * Determines whether a student is allowed to see a Study Scroll.
 * Anti-overload rule:
 * - Never show unpublished or held scrolls.
 * - Never show future weeks/realms (week > activeWeek) UNLESS the professor explicitly
 *   released it early as Advance Study (isAdvanceStudy = true).
 */
export function isScrollVisibleToStudent(
  item: StudyScrollMaterial,
  activeWeek: number
): boolean {
  if (!item.isPublished || item.isHeld) return false;
  const week = resolveScrollWeek(item);
  if (week <= activeWeek) return true;
  return Boolean(item.isAdvanceStudy);
}

export type StudentScrollTimeStatus = 'this-week' | 'past' | 'advance';

export function getStudentScrollTimeStatus(
  item: StudyScrollMaterial,
  activeWeek: number
): StudentScrollTimeStatus {
  const week = resolveScrollWeek(item);
  if (week === activeWeek) return 'this-week';
  if (week < activeWeek) return 'past';
  return 'advance';
}

function readLocalMaterials(): StudyScrollMaterial[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.map((m) => ({
          ...m,
          releaseWeek:
            typeof m.releaseWeek === 'number' ? m.releaseWeek : extractReleaseWeek(String(m.title || '')),
          isAdvanceStudy: Boolean(m.isAdvanceStudy),
          isHeld: Boolean(m.isHeld),
        }))
      : [];
  } catch {
    return [];
  }
}

function writeLocalMaterials(items: StudyScrollMaterial[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

function mapDbRow(row: Record<string, unknown>): StudyScrollMaterial {
  const title = String(row.title || '');
  const rawWeek = typeof row.release_week === 'number' ? row.release_week : extractReleaseWeek(title);
  return {
    id: String(row.id),
    subjectCode: String(row.subject_code || 'CP1'),
    topicId: String(row.topic_id),
    title,
    materialType: (row.material_type as StudyMaterialType) || 'notes',
    content: String(row.content || ''),
    codeSnippet: (row.code_snippet as string | null) ?? null,
    attachmentUrl: (row.attachment_url as string | null) ?? null,
    attachmentLabel: (row.attachment_label as string | null) ?? null,
    isPublished: row.is_published !== false,
    releaseWeek: rawWeek ?? null,
    isAdvanceStudy: Boolean(row.is_advance_study),
    isHeld: Boolean(row.is_held),
    authorId: (row.author_id as string | null) ?? null,
    authorName: String(row.author_name || 'Professor'),
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

function buildDefaultBlueprintScrolls(): StudyScrollMaterial[] {
  const now = new Date().toISOString();
  return getAllWeeklyBlueprints().map((bp, idx) => ({
    id: `default-scroll-w${bp.releaseWeek}-${bp.materialType}-${idx}`,
    subjectCode: 'CP1',
    topicId: bp.topicId,
    title: bp.title,
    materialType: bp.materialType,
    content: buildAiContentForTemplate(bp, { activeWeek: bp.releaseWeek }, false),
    codeSnippet: bp.codeSnippet || null,
    attachmentUrl: bp.attachmentUrl || null,
    attachmentLabel: bp.attachmentLabel || null,
    isPublished: true,
    releaseWeek: bp.releaseWeek,
    isAdvanceStudy: false,
    isHeld: false,
    authorId: null,
    authorName: 'CITCS Faculty (SmartLearn Archive)',
    createdAt: now,
    updatedAt: now,
  }));
}

function mergeWithDefaultBlueprintScrolls(existing: StudyScrollMaterial[]): StudyScrollMaterial[] {
  const defaults = buildDefaultBlueprintScrolls();
  const merged = [...existing];

  for (const def of defaults) {
    const defWeek = resolveScrollWeek(def);
    const alreadyHas = merged.some(
      (m) =>
        m.topicId === def.topicId &&
        ((resolveScrollWeek(m) === defWeek && m.materialType === def.materialType) ||
          m.title.trim().toLowerCase() === def.title.trim().toLowerCase())
    );
    if (!alreadyHas) {
      merged.push(def);
    }
  }
  return merged;
}

export async function loadStudyScrollMaterials(options?: {
  topicId?: string;
  publishedOnly?: boolean;
}): Promise<StudyScrollMaterial[]> {
  const supabase = createClient();
  let base: StudyScrollMaterial[] = [];

  try {
    let query = supabase
      .from('study_scroll_materials')
      .select('*')
      .order('created_at', { ascending: false });

    if (options?.topicId) {
      query = query.eq('topic_id', options.topicId);
    }
    if (options?.publishedOnly) {
      query = query.eq('is_published', true);
    }

    const { data, error } = await query;
    if (!error && Array.isArray(data) && data.length > 0) {
      base = data.map((row) => mapDbRow(row as Record<string, unknown>));
      if (!options?.topicId && !options?.publishedOnly) {
        writeLocalMaterials(base);
      }
    }
  } catch {
    // Fall back to local cache + built-in syllabus scrolls when table is empty / unmigrated
  }

  if (base.length === 0) {
    base = readLocalMaterials();
  }

  // Always merge any missing built-in CP1 weekly syllabus scrolls so desktop & mobile
  // stay 100% synced and never get stuck with a partial/stale localStorage cache!
  let result = mergeWithDefaultBlueprintScrolls(base);

  if (options?.topicId) {
    result = result.filter((m) => m.topicId === options.topicId);
  }
  if (options?.publishedOnly) {
    result = result.filter((m) => m.isPublished);
  }
  return result;
}

export interface CreateStudyScrollInput {
  subjectCode?: string;
  topicId: string;
  title: string;
  materialType: StudyMaterialType;
  content: string;
  codeSnippet?: string;
  attachmentUrl?: string;
  attachmentLabel?: string;
  isPublished?: boolean;
  releaseWeek?: number | null;
  isAdvanceStudy?: boolean;
  isHeld?: boolean;
  authorId?: string;
  authorName?: string;
}

export async function createStudyScrollMaterial(
  input: CreateStudyScrollInput
): Promise<StudyScrollMaterial> {
  const now = new Date().toISOString();
  const weekVal = input.releaseWeek ?? extractReleaseWeek(input.title) ?? inferDefaultWeekForTopic(input.topicId);
  const basePayload = {
    subject_code: input.subjectCode || 'CP1',
    topic_id: input.topicId,
    title: input.title.trim(),
    material_type: input.materialType,
    content: input.content.trim(),
    code_snippet: input.codeSnippet?.trim() || null,
    attachment_url: input.attachmentUrl?.trim() || null,
    attachment_label: input.attachmentLabel?.trim() || null,
    is_published: input.isPublished ?? true,
    author_id: input.authorId || null,
    author_name: input.authorName || 'Professor',
  };
  const extendedPayload = {
    ...basePayload,
    release_week: weekVal,
    is_advance_study: Boolean(input.isAdvanceStudy),
    is_held: Boolean(input.isHeld),
  };

  const supabase = createClient();
  try {
    let { data, error } = await supabase
      .from('study_scroll_materials')
      .insert(extendedPayload)
      .select('*')
      .single();

    // Graceful fallback if migration 33 columns aren't applied yet
    if (error) {
      const retry = await supabase
        .from('study_scroll_materials')
        .insert(basePayload)
        .select('*')
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (!error && data) {
      const created = {
        ...mapDbRow(data as Record<string, unknown>),
        releaseWeek: weekVal,
        isAdvanceStudy: Boolean(input.isAdvanceStudy),
        isHeld: Boolean(input.isHeld),
      };
      const existing = readLocalMaterials().filter((m) => m.id !== created.id);
      writeLocalMaterials([created, ...existing]);
      return created;
    }
  } catch {
    // Fall back to local storage
  }

  const fallback: StudyScrollMaterial = {
    id: `local-scroll-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    subjectCode: basePayload.subject_code,
    topicId: basePayload.topic_id,
    title: basePayload.title,
    materialType: basePayload.material_type,
    content: basePayload.content,
    codeSnippet: basePayload.code_snippet,
    attachmentUrl: basePayload.attachment_url,
    attachmentLabel: basePayload.attachment_label,
    isPublished: basePayload.is_published,
    releaseWeek: weekVal,
    isAdvanceStudy: Boolean(input.isAdvanceStudy),
    isHeld: Boolean(input.isHeld),
    authorId: basePayload.author_id,
    authorName: basePayload.author_name,
    createdAt: now,
    updatedAt: now,
  };
  writeLocalMaterials([fallback, ...readLocalMaterials()]);
  return fallback;
}

export async function updateStudyScrollStatus(
  id: string,
  patch: { isPublished?: boolean; isAdvanceStudy?: boolean; isHeld?: boolean }
): Promise<void> {
  const now = new Date().toISOString();
  const supabase = createClient();
  const dbExtended: Record<string, unknown> = { updated_at: now };
  const dbBase: Record<string, unknown> = { updated_at: now };

  if (patch.isPublished !== undefined) {
    dbExtended.is_published = patch.isPublished;
    dbBase.is_published = patch.isPublished;
  }
  if (patch.isAdvanceStudy !== undefined) {
    dbExtended.is_advance_study = patch.isAdvanceStudy;
  }
  if (patch.isHeld !== undefined) {
    dbExtended.is_held = patch.isHeld;
  }

  try {
    const { error } = await supabase
      .from('study_scroll_materials')
      .update(dbExtended)
      .eq('id', id);
    if (error && patch.isPublished !== undefined) {
      await supabase.from('study_scroll_materials').update(dbBase).eq('id', id);
    }
  } catch {
    // Ignore when running on local fallback
  }

  const updated = readLocalMaterials().map((m) =>
    m.id === id
      ? {
          ...m,
          isPublished: patch.isPublished ?? m.isPublished,
          isAdvanceStudy: patch.isAdvanceStudy ?? m.isAdvanceStudy,
          isHeld: patch.isHeld ?? m.isHeld,
          updatedAt: now,
        }
      : m
  );
  writeLocalMaterials(updated);
}

export async function toggleStudyScrollPublished(
  id: string,
  isPublished: boolean
): Promise<void> {
  await updateStudyScrollStatus(id, { isPublished });
}

export async function deleteStudyScrollMaterial(id: string): Promise<void> {
  const supabase = createClient();
  try {
    await supabase.from('study_scroll_materials').delete().eq('id', id);
  } catch {
    // Ignore when running on local fallback
  }

  writeLocalMaterials(readLocalMaterials().filter((m) => m.id !== id));
}

// ── PER-STUDENT "MARK AS READ / COMPLETED" TRACKING ──

function readLocalReadIds(studentId: string): string[] {
  if (typeof window === 'undefined' || !studentId) return [];
  try {
    const raw = window.localStorage.getItem(`${READ_STORAGE_PREFIX}${studentId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function writeLocalReadIds(studentId: string, ids: string[]): void {
  if (typeof window === 'undefined' || !studentId) return;
  try {
    window.localStorage.setItem(`${READ_STORAGE_PREFIX}${studentId}`, JSON.stringify(ids));
  } catch {
    // Ignore storage errors
  }
}

export async function loadStudentReadScrollIds(studentId?: string | null): Promise<Set<string>> {
  if (!studentId) return new Set();
  const localIds = readLocalReadIds(studentId);
  const supabase = createClient();
  try {
    const { data, error } = await supabase
      .from('student_scroll_reads')
      .select('scroll_id')
      .eq('student_id', studentId);
    if (!error && Array.isArray(data)) {
      const merged = Array.from(
        new Set([...localIds, ...data.map((r) => String((r as { scroll_id: string }).scroll_id))])
      );
      writeLocalReadIds(studentId, merged);
      return new Set(merged);
    }
  } catch {
    // Fall back to local cache if table not migrated yet
  }
  return new Set(localIds);
}

export async function setStudentScrollRead(
  studentId: string | undefined | null,
  scrollId: string,
  isRead: boolean
): Promise<Set<string>> {
  if (!studentId) return new Set();
  const current = new Set(readLocalReadIds(studentId));
  if (isRead) current.add(scrollId);
  else current.delete(scrollId);
  const nextList = Array.from(current);
  writeLocalReadIds(studentId, nextList);

  const supabase = createClient();
  try {
    if (isRead) {
      await supabase
        .from('student_scroll_reads')
        .upsert({ student_id: studentId, scroll_id: scrollId, read_at: new Date().toISOString() });
    } else {
      await supabase
        .from('student_scroll_reads')
        .delete()
        .eq('student_id', studentId)
        .eq('scroll_id', scrollId);
    }
  } catch {
    // Ignore when table is not yet migrated
  }
  return current;
}

// ── AI-AUTOMATED WEEKLY STUDY SCROLL CATALOG (3-Part Pack Per Week: Lecture Notes + Video Guide + Lab Handout) ──

export interface VerifiedResourceTemplate {
  topicId: string;
  releaseWeek: number;
  termPeriod: StudyTermPeriod;
  title: string;
  materialType: StudyMaterialType;
  content: string;
  codeSnippet?: string;
  attachmentUrl?: string;
  attachmentLabel?: string;
}

interface WeeklyLessonSeed {
  topicId: string;
  releaseWeek: number;
  termPeriod: StudyTermPeriod;
  cloCode: string;
  lessonTitle: string;
  notesSummary: string;
  codeSnippet: string;
  videoTitle: string;
  videoSummary: string;
  videoUrl: string;
  videoLabel: string;
  handoutTitle: string;
  handoutSummary: string;
  handoutUrl: string;
  handoutLabel: string;
}

const CP1_WEEKLY_LESSON_SEEDS: WeeklyLessonSeed[] = [
  // ── REALM 01: SYNTAX VALLEY (PRELIMS · WEEKS 1–3) ──
  {
    topicId: 'cp1_variables',
    releaseWeek: 1,
    termPeriod: 'prelim',
    cloCode: 'CLO1',
    lessonTitle: 'Week 1 · Variables, Identifiers & Constants in C++',
    notesSummary:
      'Week 1 Lecture Notes (CLO1): Learn how C++ reserves named memory containers using variables and const values, valid identifier naming rules, and basic cout output.',
    codeSnippet: `#include <iostream>
#include <string>
using namespace std;

int main() {
    const int MAX_HP = 100;
    string hero = "Kael";
    cout << hero << " starts with " << MAX_HP << " HP." << endl;
    return 0;
}`,
    videoTitle: 'Week 1 Video & Reference · C++ Variables & Constants Walkthrough',
    videoSummary:
      'Step-by-step visual walkthrough on declaring variables, choosing valid identifiers, and locking constants with const before Monday class.',
    videoUrl: 'https://www.learncpp.com/cpp-tutorial/introduction-to-objects-and-variables/',
    videoLabel: 'Open LearnCpp Variables Guide',
    handoutTitle: 'Week 1 Lab Handout · Variable Declaration & Output Drills',
    handoutSummary:
      'Hands-on C++ exercises: declare typed hero stats (int, double, string, const), spot invalid identifier names, and trace cout output.',
    handoutUrl: 'https://www.w3schools.com/cpp/cpp_variables.asp',
    handoutLabel: 'Open W3Schools Variables Lab',
  },
  {
    topicId: 'cp1_variables',
    releaseWeek: 2,
    termPeriod: 'prelim',
    cloCode: 'CLO1',
    lessonTitle: 'Week 2 · Primitive Data Types, Precision & Type Casting',
    notesSummary:
      'Week 2 Lecture Notes (CLO1): Deep dive into int, double, char, bool, and string memory behavior—and how to prevent integer division truncation (5 / 2 vs 5.0 / 2) using static_cast<double>.',
    codeSnippet: `int total = 5, count = 2;
double exactAvg = static_cast<double>(total) / count; // 2.5
cout << "Exact Average: " << exactAvg << endl;`,
    videoTitle: 'Week 2 Video & Reference · Fundamental Data Types & Casting',
    videoSummary:
      'Visual reference covering numeric precision, char vs string quotes, and explicit type conversion in C++.',
    videoUrl: 'https://www.learncpp.com/cpp-tutorial/introduction-to-fundamental-data-types/',
    videoLabel: 'Open LearnCpp Data Types Guide',
    handoutTitle: 'Week 2 Lab Handout · Data Type & Division Precision Practice',
    handoutSummary:
      'Practice converting integers to doubles safely, predicting expression types, and fixing common truncation bugs.',
    handoutUrl: 'https://www.w3schools.com/cpp/cpp_data_types.asp',
    handoutLabel: 'Open Data Types Practice Lab',
  },
  {
    topicId: 'cp1_variables',
    releaseWeek: 3,
    termPeriod: 'prelim',
    cloCode: 'CLO1',
    lessonTitle: 'Week 3 · Standard Input (cin), Expressions & Arithmetic Operators',
    notesSummary:
      'Week 3 Lecture Notes (CLO1): Read user input cleanly with cin and getline(), apply arithmetic operator precedence (*, /, %, +, -), and prepare for Syntax Valley.',
    codeSnippet: `int score;
cout << "Enter score: ";
cin >> score;
int remainder = score % 10;`,
    videoTitle: 'Week 3 Video & Reference · Console I/O (cin / cout) & Modulo',
    videoSummary:
      'Guided walkthrough on interactive console input/output, operator precedence, and modulo (%) calculations.',
    videoUrl: 'https://www.learncpp.com/cpp-tutorial/introduction-to-iostream-cout-cin-and-endl/',
    videoLabel: 'Open LearnCpp I/O Guide',
    handoutTitle: 'Week 3 Lab Handout · Interactive Input & Operators Worksheet',
    handoutSummary:
      'Build a mini grade calculator using cin, arithmetic expressions, and formatted cout output.',
    handoutUrl: 'https://www.w3schools.com/cpp/cpp_user_input.asp',
    handoutLabel: 'Open C++ Input & Operators Lab',
  },

  // ── REALM 02: LOGIC GATE KEEP (PRELIMS · WEEKS 4–6) ──
  {
    topicId: 'cp1_conditionals',
    releaseWeek: 4,
    termPeriod: 'prelim',
    cloCode: 'CLO2',
    lessonTitle: 'Week 4 · Boolean Expressions & If-Else Branching',
    notesSummary:
      'Week 4 Lecture Notes (CLO2): Direct program execution down true/false branches using relational operators (==, !=, <, <=, >, >=) and clean if / else if / else ladders.',
    codeSnippet: `int score = 86;
if (score >= 90) {
    cout << "High Mastery" << endl;
} else if (score >= 75) {
    cout << "Passed" << endl;
} else {
    cout << "Needs Review" << endl;
}`,
    videoTitle: 'Week 4 Video & Reference · If-Else Control Flow Walkthrough',
    videoSummary:
      'Visual guide on tracing if / else if / else branches and ordering conditions from narrowest to broadest.',
    videoUrl: 'https://www.learncpp.com/cpp-tutorial/if-statements-and-blocks/',
    videoLabel: 'Open LearnCpp If-Else Guide',
    handoutTitle: 'Week 4 Lab Handout · Branching & Decision Tree Exercises',
    handoutSummary:
      'Write multi-branch grading and threshold programs while avoiding the semicolon-after-if trap.',
    handoutUrl: 'https://www.w3schools.com/cpp/cpp_conditions.asp',
    handoutLabel: 'Open W3Schools Conditions Lab',
  },
  {
    topicId: 'cp1_conditionals',
    releaseWeek: 5,
    termPeriod: 'prelim',
    cloCode: 'CLO2',
    lessonTitle: 'Week 5 · Compound Logic (&&, ||, !) & Nested Conditionals',
    notesSummary:
      'Week 5 Lecture Notes (CLO2): Combine multiple boolean rules with Logical AND (&&), OR (||), and NOT (!), understand short-circuit evaluation, and trace operator precedence (&& before ||).',
    codeSnippet: `bool hasPass = true;
int week = 5;
if (hasPass && week >= 4) {
    cout << "Logic Gate Keep Unlocked!" << endl;
}`,
    videoTitle: 'Week 5 Video & Reference · Logical Operators & Truth Tables',
    videoSummary:
      'Walkthrough on evaluating compound boolean expressions, truth tables, and nested if blocks.',
    videoUrl: 'https://www.learncpp.com/cpp-tutorial/logical-operators/',
    videoLabel: 'Open LearnCpp Logical Ops Guide',
    handoutTitle: 'Week 5 Lab Handout · Compound Boolean Gate Drills',
    handoutSummary:
      'Evaluate truth tables and debug compound && / || access-control conditions.',
    handoutUrl: 'https://www.w3schools.com/cpp/cpp_operators_logical.asp',
    handoutLabel: 'Open Logical Operators Lab',
  },
  {
    topicId: 'cp1_conditionals',
    releaseWeek: 6,
    termPeriod: 'prelim',
    cloCode: 'CLO2',
    lessonTitle: 'Week 6 · Multi-Way Switch Statements & Prelim Review',
    notesSummary:
      'Week 6 Lecture Notes (CLO2): Build clean menu routers with switch, case, break;, and default—and practice spotting fall-through bugs before Prelims.',
    codeSnippet: `char grade = 'B';
switch (grade) {
    case 'A': cout << "Excellent"; break;
    case 'B': cout << "Good"; break;
    default:  cout << "Review"; break;
}`,
    videoTitle: 'Week 6 Video & Reference · Switch Statements & Fall-Through',
    videoSummary:
      'Step-by-step guide to switch-case branching, break guarding, and Prelim review patterns.',
    videoUrl: 'https://www.learncpp.com/cpp-tutorial/switch-statement-basics/',
    videoLabel: 'Open LearnCpp Switch Guide',
    handoutTitle: 'Week 6 Lab Handout · Switch Menu & Prelim Prep Worksheet',
    handoutSummary:
      'Complete a command-menu router using switch/case and fix intentional fall-through bugs.',
    handoutUrl: 'https://www.w3schools.com/cpp/cpp_switch.asp',
    handoutLabel: 'Open C++ Switch Lab',
  },

  // ── REALM 03: LOOPING LABYRINTH (MIDTERMS · WEEKS 7–9) ──
  {
    topicId: 'cp1_loops',
    releaseWeek: 7,
    termPeriod: 'midterm',
    cloCode: 'CLO3',
    lessonTitle: 'Week 7 · While & Do-While Loops (Condition-Controlled Iteration)',
    notesSummary:
      'Week 7 Lecture Notes (CLO3): Compare entry-controlled while loops (0 or more runs) vs. exit-controlled do-while loops (at least 1 run), and guarantee counter updates to prevent infinite loops.',
    codeSnippet: `int lives = 3;
while (lives > 0) {
    cout << "Lives left: " << lives << endl;
    lives--;
}`,
    videoTitle: 'Week 7 Video & Reference · While vs Do-While Walkthrough',
    videoSummary:
      'Visual trace of entry-controlled vs exit-controlled loops and input-validation loops.',
    videoUrl: 'https://www.learncpp.com/cpp-tutorial/introduction-to-loops-and-while-statements/',
    videoLabel: 'Open LearnCpp While Guide',
    handoutTitle: 'Week 7 Lab Handout · Loop Counter & Sentinel Drills',
    handoutSummary:
      'Trace while/do-while outputs and fix infinite loop bugs caused by missing counter updates.',
    handoutUrl: 'https://www.w3schools.com/cpp/cpp_while_loop.asp',
    handoutLabel: 'Open W3Schools While Lab',
  },
  {
    topicId: 'cp1_loops',
    releaseWeek: 8,
    termPeriod: 'midterm',
    cloCode: 'CLO3',
    lessonTitle: 'Week 8 · For Loops, Accumulators & Off-By-One Prevention',
    notesSummary:
      'Week 8 Lecture Notes (CLO3): Master the 3 pillars of a for loop (init; condition; update), trace exact iteration counts, and distinguish < n from <= n.',
    codeSnippet: `int total = 0;
for (int step = 1; step <= 5; step++) {
    total += step; // 1 + 2 + 3 + 4 + 5 = 15
}
cout << "Sum: " << total << endl;`,
    videoTitle: 'Week 8 Video & Reference · For Loop Mechanics & Tracing',
    videoSummary:
      'Guided walkthrough on for-loop execution order, step increments, and accumulator patterns.',
    videoUrl: 'https://www.learncpp.com/cpp-tutorial/for-statements/',
    videoLabel: 'Open LearnCpp For Loops Guide',
    handoutTitle: 'Week 8 Lab Handout · Accumulator & Iteration Trace Lab',
    handoutSummary:
      'Compute sums, averages, and step sequences while eliminating off-by-one boundary errors.',
    handoutUrl: 'https://www.w3schools.com/cpp/cpp_for_loop.asp',
    handoutLabel: 'Open W3Schools For Loop Lab',
  },
  {
    topicId: 'cp1_loops',
    releaseWeek: 9,
    termPeriod: 'midterm',
    cloCode: 'CLO3',
    lessonTitle: 'Week 9 · Nested Loops, Break & Continue Trace Drills',
    notesSummary:
      'Week 9 Lecture Notes (CLO3): Trace 2D grid/pattern nested loops and predict exact outputs when break (exit loop) or continue (skip iteration) triggers.',
    codeSnippet: `for (int i = 1; i <= 5; i++) {
    if (i == 3) continue; // skips 3
    cout << i << " ";
}`,
    videoTitle: 'Week 9 Video & Reference · Break, Continue & Nested Loops',
    videoSummary:
      'Step-by-step guide to controlling inner vs outer loop iterations cleanly.',
    videoUrl: 'https://www.learncpp.com/cpp-tutorial/break-and-continue/',
    videoLabel: 'Open LearnCpp Break/Continue',
    handoutTitle: 'Week 9 Lab Handout · Pattern Printing & Break/Continue Lab',
    handoutSummary:
      'Build multiplication tables and star grids using nested loops, break, and continue.',
    handoutUrl: 'https://www.w3schools.com/cpp/cpp_break.asp',
    handoutLabel: 'Open Break & Continue Lab',
  },

  // ── REALM 04: FUNCTION FORGE (MIDTERMS · WEEKS 10–12) ──
  {
    topicId: 'cp1_functions',
    releaseWeek: 10,
    termPeriod: 'midterm',
    cloCode: 'CLO4',
    lessonTitle: 'Week 10 · Function Declarations, Prototypes & Void vs Return',
    notesSummary:
      'Week 10 Lecture Notes (CLO4): Decompose large programs into modular functions with typed return values, clean signatures, and prototypes declared above main().',
    codeSnippet: `int clampScore(int raw, int maxVal) {
    if (raw > maxVal) return maxVal;
    return raw < 0 ? 0 : raw;
}`,
    videoTitle: 'Week 10 Video & Reference · C++ Functions & Return Values',
    videoSummary:
      'Visual guide on writing reusable functions, forward declarations, and void vs typed returns.',
    videoUrl: 'https://www.learncpp.com/cpp-tutorial/introduction-to-functions/',
    videoLabel: 'Open LearnCpp Functions Guide',
    handoutTitle: 'Week 10 Lab Handout · Modular Helper Functions Lab',
    handoutSummary:
      'Practice extracting repeated logic into clean functions with proper prototypes and return values.',
    handoutUrl: 'https://www.w3schools.com/cpp/cpp_functions.asp',
    handoutLabel: 'Open W3Schools Functions Lab',
  },
  {
    topicId: 'cp1_functions',
    releaseWeek: 11,
    termPeriod: 'midterm',
    cloCode: 'CLO4',
    lessonTitle: 'Week 11 · Parameters: Pass-by-Value vs Pass-by-Reference (&)',
    notesSummary:
      'Week 11 Lecture Notes (CLO4): Understand why pass-by-value protects caller data via copies while pass-by-reference (&) allows functions to update the original variable directly.',
    codeSnippet: `void addBonus(int& xp, int bonus) {
    xp += bonus; // modifies caller's xp
}`,
    videoTitle: 'Week 11 Video & Reference · Pass-by-Value vs Reference (&)',
    videoSummary:
      'Walkthrough illustrating memory copies vs reference aliases when passing arguments.',
    videoUrl: 'https://www.learncpp.com/cpp-tutorial/pass-by-lvalue-reference/',
    videoLabel: 'Open LearnCpp References Guide',
    handoutTitle: 'Week 11 Lab Handout · Parameter Passing & Swap Drills',
    handoutSummary:
      'Implement swap() and stat-update helpers comparing value parameters against reference (&) parameters.',
    handoutUrl: 'https://www.w3schools.com/cpp/cpp_function_reference.asp',
    handoutLabel: 'Open Pass-by-Reference Lab',
  },
  {
    topicId: 'cp1_functions',
    releaseWeek: 12,
    termPeriod: 'midterm',
    cloCode: 'CLO4',
    lessonTitle: 'Week 12 · Local Scope, Lifetime & Midterm Refactoring',
    notesSummary:
      'Week 12 Lecture Notes (CLO4): Trace variable visibility inside {} blocks, avoid shadowing bugs, and refactor repeated code into reusable helper functions before Midterms.',
    codeSnippet: `int computeTotal(int a, int b) {
    int localSum = a + b; // exists only inside computeTotal
    return localSum;
}`,
    videoTitle: 'Week 12 Video & Reference · Local Scope & Variable Lifetime',
    videoSummary:
      'Step-by-step guide to block scope, avoiding global state, and clean Midterm refactoring.',
    videoUrl: 'https://www.learncpp.com/cpp-tutorial/local-variables/',
    videoLabel: 'Open LearnCpp Scope Guide',
    handoutTitle: 'Week 12 Lab Handout · Scope Tracing & Midterm Prep Lab',
    handoutSummary:
      'Trace variable lifetime across nested blocks and refactor a monolithic main() into modular functions.',
    handoutUrl: 'https://www.w3schools.com/cpp/cpp_scope.asp',
    handoutLabel: 'Open Variable Scope Lab',
  },

  // ── REALM 05: ARRAY CATACOMBS (FINALS · WEEKS 14–16) ──
  {
    topicId: 'cp1_arrays',
    releaseWeek: 14,
    termPeriod: 'finals',
    cloCode: 'CLO5',
    lessonTitle: 'Week 14 · Zero-Based Arrays & Contiguous Memory Indexing',
    notesSummary:
      'Week 14 Lecture Notes (CLO5): Declare fixed-size typed arrays, access elements via zero-based indices [0] through [size - 1], and avoid out-of-bounds memory access.',
    codeSnippet: `int vaults[3] = {14, 29, 42};
cout << "First: " << vaults[0] << ", Last: " << vaults[2] << endl;`,
    videoTitle: 'Week 14 Video & Reference · C++ Arrays & Zero-Based Indexing',
    videoSummary:
      'Visual guide on how arrays lay out elements in contiguous memory from [0] to [size - 1].',
    videoUrl: 'https://www.learncpp.com/cpp-tutorial/introduction-to-c-style-arrays/',
    videoLabel: 'Open LearnCpp Arrays Guide',
    handoutTitle: 'Week 14 Lab Handout · Array Declaration & Index Safety Lab',
    handoutSummary:
      'Initialize fixed-size arrays, read/update indexed slots, and diagnose out-of-bounds bugs.',
    handoutUrl: 'https://www.w3schools.com/cpp/cpp_arrays.asp',
    handoutLabel: 'Open W3Schools Arrays Lab',
  },
  {
    topicId: 'cp1_arrays',
    releaseWeek: 15,
    termPeriod: 'finals',
    cloCode: 'CLO5',
    lessonTitle: 'Week 15 · Array Traversal, Linear Search & Min/Max Algorithms',
    notesSummary:
      'Week 15 Lecture Notes (CLO5): Pair for loops (i = 0; i < size; i++) with arrays to sum elements, compute averages, find min/max values safely from arr[0], and search for targets.',
    codeSnippet: `int scores[4] = {78, 92, 85, 89};
int highest = scores[0];
for (int i = 1; i < 4; i++) {
    if (scores[i] > highest) highest = scores[i];
}`,
    videoTitle: 'Week 15 Video & Reference · Loops & Arrays Traversal Guide',
    videoSummary:
      'Walkthrough on traversing arrays with for loops, computing averages, and linear search.',
    videoUrl: 'https://www.learncpp.com/cpp-tutorial/arrays-and-loops/',
    videoLabel: 'Open LearnCpp Array Loops',
    handoutTitle: 'Week 15 Lab Handout · Min/Max & Linear Search Practice',
    handoutSummary:
      'Write traversal loops that find the highest/lowest scores and locate target values in an array.',
    handoutUrl: 'https://www.w3schools.com/cpp/cpp_arrays_loop.asp',
    handoutLabel: 'Open Array Loops Lab',
  },
  {
    topicId: 'cp1_arrays',
    releaseWeek: 16,
    termPeriod: 'finals',
    cloCode: 'CLO5',
    lessonTitle: 'Week 16 · Multi-Dimensional (2D) Arrays & Finals Synthesis',
    notesSummary:
      'Week 16 Lecture Notes (CLO5): Model tables and grids using 2D arrays (grid[row][col]) with nested for loops and complete the Array Apothecary readiness checklist.',
    codeSnippet: `int grid[2][3] = {{1, 2, 3}, {4, 5, 6}};
for (int r = 0; r < 2; r++) {
    for (int c = 0; c < 3; c++) cout << grid[r][c] << " ";
}`,
    videoTitle: 'Week 16 Video & Reference · 2D Arrays & Nested Grid Loops',
    videoSummary:
      'Step-by-step guide to row/column indexing in 2D arrays and Finals synthesis review.',
    videoUrl: 'https://www.learncpp.com/cpp-tutorial/multidimensional-c-style-arrays/',
    videoLabel: 'Open LearnCpp 2D Arrays',
    handoutTitle: 'Week 16 Lab Handout · 2D Grid Matrix & Finals Prep Lab',
    handoutSummary:
      'Traverse a 2D score matrix to compute row totals and prepare for the Finals assessment.',
    handoutUrl: 'https://www.w3schools.com/cpp/cpp_arrays_multi.asp',
    handoutLabel: 'Open 2D Arrays Lab',
  },
];

function expandWeeklySeedToPack(seed: WeeklyLessonSeed): VerifiedResourceTemplate[] {
  return [
    {
      topicId: seed.topicId,
      releaseWeek: seed.releaseWeek,
      termPeriod: seed.termPeriod,
      title: seed.lessonTitle,
      materialType: 'notes',
      content: seed.notesSummary,
      codeSnippet: seed.codeSnippet,
    },
    {
      topicId: seed.topicId,
      releaseWeek: seed.releaseWeek,
      termPeriod: seed.termPeriod,
      title: seed.videoTitle,
      materialType: 'video',
      content: seed.videoSummary,
      attachmentUrl: seed.videoUrl,
      attachmentLabel: seed.videoLabel,
    },
    {
      topicId: seed.topicId,
      releaseWeek: seed.releaseWeek,
      termPeriod: seed.termPeriod,
      title: seed.handoutTitle,
      materialType: 'handout',
      content: seed.handoutSummary,
      attachmentUrl: seed.handoutUrl,
      attachmentLabel: seed.handoutLabel,
    },
  ];
}

export const VERIFIED_CP1_RESOURCE_PACKS: Record<string, VerifiedResourceTemplate[]> =
  CP1_WEEKLY_LESSON_SEEDS.reduce<Record<string, VerifiedResourceTemplate[]>>((acc, seed) => {
    if (!acc[seed.topicId]) acc[seed.topicId] = [];
    acc[seed.topicId].push(...expandWeeklySeedToPack(seed));
    return acc;
  }, {});

export function getAllWeeklyBlueprints(): VerifiedResourceTemplate[] {
  return Object.values(VERIFIED_CP1_RESOURCE_PACKS)
    .flat()
    .sort((a, b) => a.releaseWeek - b.releaseWeek);
}

export interface AiScrollClassContext {
  lowCapabilityCount?: number;
  totalAttempts?: number;
  avgPercentage?: number | null;
  activeWeek?: number;
}

export function buildAiContentForTemplate(
  template: VerifiedResourceTemplate,
  context?: AiScrollClassContext,
  isAdvanceStudy = false
): string {
  const lowCount = context?.lowCapabilityCount ?? 0;
  const total = context?.totalAttempts ?? 0;

  let aiNote = '';
  if (lowCount > 0 && total > 0) {
    aiNote = `\n\n[AI Class Adaptation · Week ${template.releaseWeek}] Detected ${lowCount} of ${total} student(s) in the Low capability band (avg ${context?.avgPercentage ?? 0}%). Trace the C++ snippet line-by-line before attempting the next Realm trial.`;
  } else if (total > 0) {
    aiNote = `\n\n[AI Class Adaptation · Week ${template.releaseWeek}] ${total} student(s) completed the Entrance Pass (avg ${context?.avgPercentage ?? 0}%). Use this weekly scroll as a focused pre-class refresher.`;
  } else if (isAdvanceStudy) {
    aiNote = `\n\n[Advance Study · Week ${template.releaseWeek}] Released early by your professor for optional advance reading ahead of Week ${template.releaseWeek}.`;
  } else {
    aiNote = `\n\n[AI Auto-Release · Week ${template.releaseWeek}] Automatically published on schedule (Sunday 5:00 PM pre-class window) for Week ${template.releaseWeek}.`;
  }

  return `${template.content}${aiNote}`;
}

export function buildAiDraftForTopic(
  topicId: string,
  context?: AiScrollClassContext
): VerifiedResourceTemplate {
  const pack = VERIFIED_CP1_RESOURCE_PACKS[topicId] || VERIFIED_CP1_RESOURCE_PACKS.cp1_variables;
  const activeWeek = context?.activeWeek ?? 4;
  const base =
    pack.find((item) => item.releaseWeek === activeWeek) ||
    pack.filter((item) => item.releaseWeek <= activeWeek).slice(-1)[0] ||
    pack[0];

  return {
    ...base,
    content: buildAiContentForTemplate(base, context, base.releaseWeek > activeWeek),
  };
}

/**
 * Publishes or creates the complete 3-part weekly Study Pack (Lecture Notes + Video Guide + Lab Handout)
 * for ONE specific week (either on-time for Week <= activeWeek, or explicitly as Advance Study for Week > activeWeek).
 */
export async function aiPublishWeekPack(options: {
  week: number;
  topicId?: string;
  existingMaterials: StudyScrollMaterial[];
  activeWeek: number;
  asAdvanceStudy?: boolean;
  classContext?: AiScrollClassContext;
  authorId?: string;
  authorName?: string;
}): Promise<{ created: StudyScrollMaterial[]; updatedIds: string[]; updatedMaterials: StudyScrollMaterial[] }> {
  const { week, topicId, existingMaterials, activeWeek, asAdvanceStudy = false } = options;
  const templates = getAllWeeklyBlueprints().filter(
    (bp) => bp.releaseWeek === week && (!topicId || bp.topicId === topicId)
  );
  const isFuture = week > activeWeek;
  const advanceFlag = isFuture && asAdvanceStudy;

  let working = [...existingMaterials];
  const created: StudyScrollMaterial[] = [];
  const updatedIds: string[] = [];

  for (const template of templates) {
    const existing = working.find(
      (m) =>
        m.topicId === template.topicId &&
        ((resolveScrollWeek(m) === template.releaseWeek && m.materialType === template.materialType) ||
          m.title.trim().toLowerCase() === template.title.trim().toLowerCase())
    );

    if (existing) {
      if (!existing.isPublished || existing.isHeld) {
        await updateStudyScrollStatus(existing.id, {
          isPublished: true,
          isHeld: false,
          isAdvanceStudy: advanceFlag,
        });
        updatedIds.push(existing.id);
        working = working.map((m) =>
          m.id === existing.id
            ? { ...m, isPublished: true, isHeld: false, isAdvanceStudy: advanceFlag }
            : m
        );
      }
      continue;
    }

    const item = await createStudyScrollMaterial({
      subjectCode: 'CP1',
      topicId: template.topicId,
      title: template.title,
      materialType: template.materialType,
      content: buildAiContentForTemplate(template, options.classContext, advanceFlag),
      codeSnippet: template.codeSnippet,
      attachmentUrl: template.attachmentUrl,
      attachmentLabel: template.attachmentLabel,
      isPublished: true,
      releaseWeek: template.releaseWeek,
      isAdvanceStudy: advanceFlag,
      isHeld: false,
      authorId: options.authorId,
      authorName: advanceFlag
        ? `${options.authorName || 'Professor'} (Advance Study)`
        : `${options.authorName || 'Professor'} (AI Auto-Release)`,
    });
    created.push(item);
    working = [item, ...working];
  }

  return { created, updatedIds, updatedMaterials: working };
}

/**
 * Anti-Overload AI Sync:
 * Automatically publishes the full 3-part pack (Lecture Notes + Video Guide + Lab Handout)
 * ONLY for weeks where `releaseWeek <= activeWeek` (never dumps future Realms/weeks onto students!).
 * Respects any scroll explicitly marked `isHeld` by the professor.
 */
export async function aiSyncActiveWeekScrolls(options: {
  activeWeek: number;
  existingMaterials: StudyScrollMaterial[];
  topicIdFilter?: string;
  getClassContext?: (topicId: string) => AiScrollClassContext;
  authorId?: string;
  authorName?: string;
}): Promise<{
  created: StudyScrollMaterial[];
  releasedIds: string[];
  updatedMaterials: StudyScrollMaterial[];
}> {
  const { activeWeek, existingMaterials, topicIdFilter } = options;
  const blueprints = getAllWeeklyBlueprints().filter(
    (bp) => bp.releaseWeek <= activeWeek && (!topicIdFilter || bp.topicId === topicIdFilter)
  );

  let working = [...existingMaterials];
  const created: StudyScrollMaterial[] = [];
  const releasedIds: string[] = [];

  for (const bp of blueprints) {
    const existing = working.find(
      (m) =>
        m.topicId === bp.topicId &&
        ((resolveScrollWeek(m) === bp.releaseWeek && m.materialType === bp.materialType) ||
          m.title.trim().toLowerCase() === bp.title.trim().toLowerCase())
    );

    if (existing) {
      // Only auto-publish if it wasn't explicitly Held by the professor
      if (!existing.isPublished && !existing.isHeld) {
        await updateStudyScrollStatus(existing.id, {
          isPublished: true,
          isAdvanceStudy: false,
        });
        releasedIds.push(existing.id);
        working = working.map((m) =>
          m.id === existing.id
            ? { ...m, isPublished: true, isAdvanceStudy: false, updatedAt: new Date().toISOString() }
            : m
        );
      }
      continue;
    }

    const ctx = options.getClassContext ? options.getClassContext(bp.topicId) : { activeWeek };
    const newItem = await createStudyScrollMaterial({
      subjectCode: 'CP1',
      topicId: bp.topicId,
      title: bp.title,
      materialType: bp.materialType,
      content: buildAiContentForTemplate(bp, { ...ctx, activeWeek }, false),
      codeSnippet: bp.codeSnippet,
      attachmentUrl: bp.attachmentUrl,
      attachmentLabel: bp.attachmentLabel,
      isPublished: true,
      releaseWeek: bp.releaseWeek,
      isAdvanceStudy: false,
      isHeld: false,
      authorId: options.authorId,
      authorName: `${options.authorName || 'Professor'} (AI Auto-Release)`,
    });
    created.push(newItem);
    working = [newItem, ...working];
  }

  return { created, releasedIds, updatedMaterials: working };
}

/**
 * Automatically releases any queued (non-held) draft Study Scrolls whose Week
 * has now been reached by the Active Syllabus Week (or real-world Sunday 5:00 PM clock).
 */
export async function autoReleaseDueStudyScrolls(
  activeWeek: number,
  materials: StudyScrollMaterial[]
): Promise<{ releasedIds: string[]; updatedMaterials: StudyScrollMaterial[] }> {
  const dueDrafts = materials.filter((m) => {
    if (m.isPublished || m.isHeld) return false;
    const week = resolveScrollWeek(m);
    return week <= activeWeek;
  });

  if (dueDrafts.length === 0) {
    return { releasedIds: [], updatedMaterials: materials };
  }

  await Promise.all(
    dueDrafts.map((m) =>
      updateStudyScrollStatus(m.id, { isPublished: true, isAdvanceStudy: false })
    )
  );
  const releasedSet = new Set(dueDrafts.map((m) => m.id));
  const updatedMaterials = materials.map((m) =>
    releasedSet.has(m.id)
      ? { ...m, isPublished: true, isAdvanceStudy: false, updatedAt: new Date().toISOString() }
      : m
  );
  return { releasedIds: Array.from(releasedSet), updatedMaterials };
}
