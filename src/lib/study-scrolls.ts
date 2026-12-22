import { createClient } from '@/lib/supabase/client';

export type StudyMaterialType = 'notes' | 'slides' | 'link' | 'video' | 'handout';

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
  authorId?: string | null;
  authorName: string;
  createdAt: string;
  updatedAt: string;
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
      'Writing a semicolon directly after if (x > 5); creates an empty body and breaks the branch.',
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
    realmTitle: 'Array Catacombs',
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

function readLocalMaterials(): StudyScrollMaterial[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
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
  return {
    id: String(row.id),
    subjectCode: String(row.subject_code || 'CP1'),
    topicId: String(row.topic_id),
    title: String(row.title),
    materialType: (row.material_type as StudyMaterialType) || 'notes',
    content: String(row.content || ''),
    codeSnippet: (row.code_snippet as string | null) ?? null,
    attachmentUrl: (row.attachment_url as string | null) ?? null,
    attachmentLabel: (row.attachment_label as string | null) ?? null,
    isPublished: row.is_published !== false,
    authorId: (row.author_id as string | null) ?? null,
    authorName: String(row.author_name || 'Professor'),
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

export async function loadStudyScrollMaterials(options?: {
  topicId?: string;
  publishedOnly?: boolean;
}): Promise<StudyScrollMaterial[]> {
  const supabase = createClient();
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
    if (!error && Array.isArray(data)) {
      const mapped = data.map((row) => mapDbRow(row as Record<string, unknown>));
      if (!options?.topicId && !options?.publishedOnly) {
        writeLocalMaterials(mapped);
      }
      return mapped;
    }
  } catch {
    // Fall back to local cache when table is not yet migrated
  }

  let local = readLocalMaterials();
  if (options?.topicId) {
    local = local.filter((m) => m.topicId === options.topicId);
  }
  if (options?.publishedOnly) {
    local = local.filter((m) => m.isPublished);
  }
  return local;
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
  authorId?: string;
  authorName?: string;
}

export async function createStudyScrollMaterial(
  input: CreateStudyScrollInput
): Promise<StudyScrollMaterial> {
  const now = new Date().toISOString();
  const payload = {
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

  const supabase = createClient();
  try {
    const { data, error } = await supabase
      .from('study_scroll_materials')
      .insert(payload)
      .select('*')
      .single();

    if (!error && data) {
      const created = mapDbRow(data as Record<string, unknown>);
      const existing = readLocalMaterials().filter((m) => m.id !== created.id);
      writeLocalMaterials([created, ...existing]);
      return created;
    }
  } catch {
    // Fall back to local storage
  }

  const fallback: StudyScrollMaterial = {
    id: `local-scroll-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    subjectCode: payload.subject_code,
    topicId: payload.topic_id,
    title: payload.title,
    materialType: payload.material_type,
    content: payload.content,
    codeSnippet: payload.code_snippet,
    attachmentUrl: payload.attachment_url,
    attachmentLabel: payload.attachment_label,
    isPublished: payload.is_published,
    authorId: payload.author_id,
    authorName: payload.author_name,
    createdAt: now,
    updatedAt: now,
  };
  writeLocalMaterials([fallback, ...readLocalMaterials()]);
  return fallback;
}

export async function toggleStudyScrollPublished(
  id: string,
  isPublished: boolean
): Promise<void> {
  const supabase = createClient();
  try {
    await supabase
      .from('study_scroll_materials')
      .update({ is_published: isPublished, updated_at: new Date().toISOString() })
      .eq('id', id);
  } catch {
    // Ignore when running on local fallback
  }

  const updated = readLocalMaterials().map((m) =>
    m.id === id ? { ...m, isPublished, updatedAt: new Date().toISOString() } : m
  );
  writeLocalMaterials(updated);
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
