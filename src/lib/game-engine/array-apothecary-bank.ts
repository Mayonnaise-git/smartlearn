import type { GameDifficultyTier } from '@/lib/game-engine/types';

export interface ApothecaryTierConfig {
  tier: GameDifficultyTier;
  label: string;
  subtitle: string;
  bpm: number;
  encounterCount: number;
  notesPerEncounter: number;
  stageBgCursed: string;
  stageBgPurified: string;
  accentHex: string;
  cloCode: string;
}

export const APOTHECARY_TIERS: Record<GameDifficultyTier, ApothecaryTierConfig> = {
  easy: {
    tier: 'easy',
    label: 'Dusk Conservatory',
    subtitle: '10 Measures · 3-Potion Rhythm Sequences (1D Indexing & Basic Loops)',
    bpm: 102,
    encounterCount: 10,
    notesPerEncounter: 3,
    stageBgCursed: '/images/array-apothecary/stage-dusk.webp',
    stageBgPurified: '/images/array-apothecary/stage-eden.webp',
    accentHex: '#38bdf8',
    cloCode: 'CP1-CLO5 · 3-Beat Array Indexing',
  },
  intermediate: {
    tier: 'intermediate',
    label: 'Dread Conservatory',
    subtitle: '15 Measures · 4-Potion Rhythm Sequences (Loops, Filters & Skips)',
    bpm: 112,
    encounterCount: 15,
    notesPerEncounter: 4,
    stageBgCursed: '/images/array-apothecary/stage-dread.webp',
    stageBgPurified: '/images/array-apothecary/stage-eden.webp',
    accentHex: '#fb923c',
    cloCode: 'CP1-CLO5 · 4-Beat Loop Traversals',
  },
  advanced: {
    tier: 'advanced',
    label: 'Blight Conservatory',
    subtitle: '20 Measures · 5-Potion Rhythm Sequences (Swaps, Modulo, Sorts & 2D)',
    bpm: 120,
    encounterCount: 20,
    notesPerEncounter: 5,
    stageBgCursed: '/images/array-apothecary/stage-blight.webp',
    stageBgPurified: '/images/array-apothecary/stage-eden.webp',
    accentHex: '#c084fc',
    cloCode: 'CP1-CLO5 · 5-Beat Mastery & 2D Arrays',
  },
};

export interface ApothecaryEncounter {
  id: string;
  title: string;
  conceptTag: string;
  prompt: string;
  dialogue: string;
  code: string;
  hint: string;
  explanation: string;
  /** 1D organ vials (always 5 crystal cylinders [0]..[4]) */
  vials: number[];
  /** Ordered sequence of vial indices (0..4) to tap in rhythm: length 3 (Easy), 4 (Int), or 5 (Adv) */
  targetSequence: number[];
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickUniqueArray(len: number, min = 12, max = 94): number[] {
  const set = new Set<number>();
  while (set.size < len) {
    set.add(randInt(min, max));
  }
  return Array.from(set);
}

function pickDistinctIndices(count: number, maxIdx = 4): number[] {
  const pool = Array.from({ length: maxIdx + 1 }, (_, i) => i);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

function fmtSeq(seq: number[]): string {
  return seq.map((i) => `[${i}]`).join(' → ');
}

// ============================================================================
// EASY (Dusk · 10 Measures · 3-Potion Sequences)
// ============================================================================
function generateEasyEncounters(): ApothecaryEncounter[] {
  const list: ApothecaryEncounter[] = [];

  // 1. Starter intro: 3 direct indices
  {
    const vials = pickUniqueArray(5);
    const seq = [0, 2, 4];
    list.push({
      id: 'easy-1',
      title: 'Zero-Index Triad',
      conceptTag: 'Direct Indexing',
      prompt: 'Tap the 3 crystal cylinders in the exact order chimed by the C++ code!',
      dialogue: 'Arrays start at [0]! Follow each chime(vials[i]) line and tap the 3 glowing tubes on the beat.',
      code: `int vials[5] = {${vials.join(', ')}};\nchime(vials[0]);\nchime(vials[2]);\nchime(vials[4]);`,
      hint: 'Tap [0] first, then [2], then [4]!',
      explanation: `The 3 lines access indices ${fmtSeq(seq)} (${seq.map((i) => vials[i]).join(', ')}).`,
      vials,
      targetSequence: seq,
    });
  }

  // 2. Basic forward for-loop (0, 1, 2)
  {
    const vials = pickUniqueArray(5);
    const seq = [0, 1, 2];
    list.push({
      id: 'easy-2',
      title: 'First Three Pipes',
      conceptTag: 'For-Loop (i < 3)',
      prompt: 'Play the 3-note loop from i = 0 while i < 3.',
      dialogue: 'A for-loop steps through consecutive indices! Strike [0], [1], and [2] in rhythm.',
      code: `int vials[5] = {${vials.join(', ')}};\nfor (int i = 0; i < 3; i++) {\n    chime(vials[i]);\n}`,
      hint: 'i takes values 0, 1, 2 and stops before 3.',
      explanation: `i < 3 runs for indices ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 3. Randomized direct 3-note chord
  {
    const vials = pickUniqueArray(5);
    const seq = pickDistinctIndices(3);
    list.push({
      id: 'easy-3',
      title: 'Custom Index Melody',
      conceptTag: 'Zero-Based Lookup',
      prompt: 'Trace each bracketed index and strike the 3 cylinders in order.',
      dialogue: 'Read each index carefully from top to bottom and play the 3-beat phrase!',
      code: `int vials[5] = {${vials.join(', ')}};\nchime(vials[${seq[0]}]);\nchime(vials[${seq[1]}]);\nchime(vials[${seq[2]}]);`,
      hint: `Tap ${fmtSeq(seq)} in order.`,
      explanation: `Each statement rings its exact zero-based slot: ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 4. Offset forward loop (i = 2; i < 5)
  {
    const vials = pickUniqueArray(5);
    const seq = [2, 3, 4];
    list.push({
      id: 'easy-4',
      title: 'Upper Half Arpeggio',
      conceptTag: 'Loop Start Offset',
      prompt: 'Play the 3 cylinders visited when i starts at 2.',
      dialogue: 'Loops do not always start at 0! Watch the starting index i = 2.',
      code: `int vials[5] = {${vials.join(', ')}};\nfor (int i = 2; i < 5; i++) {\n    chime(vials[i]);\n}`,
      hint: 'Start at index 2 and step up to 4: [2] → [3] → [4].',
      explanation: `Starting at i = 2 while i < 5 chimes ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 5. Middle 3 pipes (i = 1; i <= 3)
  {
    const vials = pickUniqueArray(5);
    const seq = [1, 2, 3];
    list.push({
      id: 'easy-5',
      title: 'Center Trio (<= 3)',
      conceptTag: 'Inclusive Bound <=',
      prompt: 'Notice the <= operator! Play all 3 cylinders visited by the loop.',
      dialogue: 'Because the condition is i <= 3, index 3 is included too!',
      code: `int vials[5] = {${vials.join(', ')}};\nfor (int i = 1; i <= 3; i++) {\n    chime(vials[i]);\n}`,
      hint: 'i = 1, 2, and 3 are all <= 3.',
      explanation: `Inclusive i <= 3 starting from 1 visits ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 6. Reverse 3-beat loop (4, 3, 2)
  {
    const vials = pickUniqueArray(5);
    const seq = [4, 3, 2];
    list.push({
      id: 'easy-6',
      title: 'Descending Triad',
      conceptTag: 'Reverse Loop (i--)',
      prompt: 'This loop counts DOWN with i--. Play the 3 pipes from right to left!',
      dialogue: 'Reverse traversal starts at the last valid index [4] and steps downward.',
      code: `int vials[5] = {${vials.join(', ')}};\nfor (int i = 4; i >= 2; i--) {\n    chime(vials[i]);\n}`,
      hint: 'Start at [4], step down to [3], then [2].',
      explanation: `Decrementing from 4 down to 2 chimes ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 7. Variable index expression (pos - 1, pos, pos + 1)
  {
    const vials = pickUniqueArray(5);
    const pos = randInt(1, 3);
    const seq = [pos - 1, pos, pos + 1];
    list.push({
      id: 'easy-7',
      title: 'Neighboring Pipes',
      conceptTag: 'Index Arithmetic',
      prompt: `With pos = ${pos}, strike vials[pos - 1], vials[pos], and vials[pos + 1].`,
      dialogue: 'Variables and arithmetic inside brackets compute indices dynamically!',
      code: `int vials[5] = {${vials.join(', ')}};\nint pos = ${pos};\nchime(vials[pos - 1]);\nchime(vials[pos]);\nchime(vials[pos + 1]);`,
      hint: `Substitute pos = ${pos}: ${pos - 1}, ${pos}, ${pos + 1}.`,
      explanation: `With pos = ${pos}, the indices resolve to ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 8. Even-index stride (i += 2)
  {
    const vials = pickUniqueArray(5);
    const seq = [0, 2, 4];
    list.push({
      id: 'easy-8',
      title: 'Even-Index Skip',
      conceptTag: 'Stride (i += 2)',
      prompt: 'Play the 3 pipes visited when i jumps by +2 each beat!',
      dialogue: 'i += 2 skips every odd tube, landing only on even indices.',
      code: `int vials[5] = {${vials.join(', ')}};\nfor (int i = 0; i < 5; i += 2) {\n    chime(vials[i]);\n}`,
      hint: 'i takes values 0, 2, and 4.',
      explanation: `Stepping by +2 visits ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 9. SIZE - 1 boundary triad
  {
    const vials = pickUniqueArray(5);
    const mid = randInt(1, 3);
    const seq = [4, mid, 0];
    list.push({
      id: 'easy-9',
      title: 'Boundary Cadence',
      conceptTag: 'SIZE - 1',
      prompt: 'Use SIZE = 5 to compute the last index, middle index, and first index!',
      dialogue: 'Remember: the last valid slot of an array of length SIZE is always SIZE - 1.',
      code: `const int SIZE = 5;\nint vials[SIZE] = {${vials.join(', ')}};\nchime(vials[SIZE - 1]);\nchime(vials[${mid}]);\nchime(vials[0]);`,
      hint: `SIZE - 1 is 4, then [${mid}], then [0].`,
      explanation: `SIZE - 1 = 4, so the sequence is ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 10. Value-filtered 3-note melody (exactly 3 vials >= 50)
  {
    const picked = pickDistinctIndices(3).sort((a, b) => a - b);
    const vials = [0, 0, 0, 0, 0];
    for (let i = 0; i < 5; i++) {
      vials[i] = picked.includes(i) ? randInt(58, 94) : randInt(14, 42);
    }
    list.push({
      id: 'easy-10',
      title: 'High-Elixir Filter',
      conceptTag: 'Conditional Traversal',
      prompt: 'Play ONLY the 3 cylinders whose value is >= 50, from left to right!',
      dialogue: 'The loop checks every pipe left-to-right, but only chimes tubes with vials[i] >= 50.',
      code: `int vials[5] = {${vials.join(', ')}};\nfor (int i = 0; i < 5; i++) {\n    if (vials[i] >= 50) chime(vials[i]);\n}`,
      hint: `Check the numbers above each glass tube for values >= 50: ${fmtSeq(picked)}.`,
      explanation: `Left-to-right, the 3 tubes with values >= 50 are ${fmtSeq(picked)}.`,
      vials,
      targetSequence: picked,
    });
  }

  return list;
}

// ============================================================================
// INTERMEDIATE (Dread · 15 Measures · 4-Potion Sequences)
// ============================================================================
function generateIntermediateEncounters(): ApothecaryEncounter[] {
  const list: ApothecaryEncounter[] = [];

  // 1. Forward 4-beat loop (0..3)
  {
    const vials = pickUniqueArray(5);
    const seq = [0, 1, 2, 3];
    list.push({
      id: 'int-1',
      title: 'Four-Beat Opening',
      conceptTag: 'For-Loop (i < 4)',
      prompt: 'Play the first 4 crystal cylinders in rhythm!',
      dialogue: 'Intermediate measures use 4-note sequences! Sweep [0] → [1] → [2] → [3].',
      code: `int vials[5] = {${vials.join(', ')}};\nfor (int i = 0; i < 4; i++) {\n    chime(vials[i]);\n}`,
      hint: 'i visits 0, 1, 2, and 3.',
      explanation: `for (int i = 0; i < 4; i++) chimes ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 2. Offset 4-beat loop (1..4)
  {
    const vials = pickUniqueArray(5);
    const seq = [1, 2, 3, 4];
    list.push({
      id: 'int-2',
      title: 'Skip the Origin',
      conceptTag: 'Offset Loop (i = 1)',
      prompt: 'Starting at i = 1, perform the 4-note ascending sequence.',
      dialogue: 'Index [0] is skipped—start right on [1] and sweep through [4]!',
      code: `int vials[5] = {${vials.join(', ')}};\nfor (int i = 1; i < 5; i++) {\n    chime(vials[i]);\n}`,
      hint: 'Tap [1] → [2] → [3] → [4].',
      explanation: `Starting at i = 1 up to i < 5 visits ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 3. Continue skip-one loop
  {
    const vials = pickUniqueArray(5);
    const skip = randInt(1, 3);
    const seq = [0, 1, 2, 3, 4].filter((x) => x !== skip);
    list.push({
      id: 'int-3',
      title: 'Continue Rest Beat',
      conceptTag: 'Loop continue',
      prompt: `Play the 4 pipes chimed when i == ${skip} is skipped with continue!`,
      dialogue: `When i hits ${skip}, continue skips that tube and jumps to the next beat.`,
      code: `int vials[5] = {${vials.join(', ')}};\nfor (int i = 0; i < 5; i++) {\n    if (i == ${skip}) continue;\n    chime(vials[i]);\n}`,
      hint: `Play all 5 tubes EXCEPT [${skip}]: ${fmtSeq(seq)}.`,
      explanation: `Skipping index ${skip} produces the 4-beat sequence ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 4. Reverse 4-beat loop (4..1)
  {
    const vials = pickUniqueArray(5);
    const seq = [4, 3, 2, 1];
    list.push({
      id: 'int-4',
      title: 'Dread Descent',
      conceptTag: 'Reverse Traversal',
      prompt: 'Play the 4 descending pipes from i = 4 while i > 0.',
      dialogue: 'Watch the strict condition i > 0: it stops right before index [0]!',
      code: `int vials[5] = {${vials.join(', ')}};\nfor (int i = 4; i > 0; i--) {\n    chime(vials[i]);\n}`,
      hint: 'i takes values 4, 3, 2, 1 (0 fails i > 0).',
      explanation: `i > 0 stops before 0, chiming ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 5. Reverse 4-beat loop (3..0)
  {
    const vials = pickUniqueArray(5);
    const seq = [3, 2, 1, 0];
    list.push({
      id: 'int-5',
      title: 'Down to Zero',
      conceptTag: 'Reverse Bound >= 0',
      prompt: 'Start at index 3 and walk down through index 0!',
      dialogue: 'With i >= 0, index [0] is the final note of the phrase.',
      code: `int vials[5] = {${vials.join(', ')}};\nfor (int i = 3; i >= 0; i--) {\n    chime(vials[i]);\n}`,
      hint: 'Tap [3] → [2] → [1] → [0].',
      explanation: `Counting down from 3 to 0 chimes ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 6. Break early loop
  {
    const vials = pickUniqueArray(5);
    const seq = [0, 1, 2, 3];
    list.push({
      id: 'int-6',
      title: 'Early Break Cadence',
      conceptTag: 'Loop break',
      prompt: 'Trace when break halts the loop and play the 4 pipes that chime!',
      dialogue: 'As soon as i == 4, break exits the loop before chime() can run.',
      code: `int vials[5] = {${vials.join(', ')}};\nfor (int i = 0; i < 5; i++) {\n    if (i == 4) break;\n    chime(vials[i]);\n}`,
      hint: 'It chimes 0, 1, 2, 3, then breaks at 4.',
      explanation: `Breaking at i == 4 leaves ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 7. Filter > threshold (exactly 4 match)
  {
    const excludeIdx = randInt(0, 4);
    const vials = [0, 0, 0, 0, 0];
    for (let i = 0; i < 5; i++) {
      vials[i] = i === excludeIdx ? randInt(12, 26) : randInt(38, 92);
    }
    const seq = [0, 1, 2, 3, 4].filter((i) => i !== excludeIdx);
    list.push({
      id: 'int-7',
      title: 'Threshold Filter (> 30)',
      conceptTag: 'Value Filter',
      prompt: 'Play the 4 cylinders with elixir value > 30, from left to right!',
      dialogue: 'One cylinder sits below 30—skip it and chime the other 4 in order!',
      code: `int vials[5] = {${vials.join(', ')}};\nfor (int i = 0; i < 5; i++) {\n    if (vials[i] > 30) chime(vials[i]);\n}`,
      hint: `Cylinder [${excludeIdx}] is ${vials[excludeIdx]} (<= 30). Play the other 4!`,
      explanation: `Skipping vials[${excludeIdx}] (${vials[excludeIdx]}) chimes ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 8. Mirror / Two-pointer endpoints (0, 4, 1, 3)
  {
    const vials = pickUniqueArray(5);
    const seq = [0, 4, 1, 3];
    list.push({
      id: 'int-8',
      title: 'Mirror Pinch Chord',
      conceptTag: 'Two-Pointer Indexing',
      prompt: 'Trace i and 4 - i for i = 0, 1 and strike the 4 mirrored pipes!',
      dialogue: 'Each iteration strikes the left pipe [i] and its mirrored partner [4 - i]!',
      code: `int vials[5] = {${vials.join(', ')}};\nfor (int i = 0; i < 2; i++) {\n    chime(vials[i]);\n    chime(vials[4 - i]);\n}`,
      hint: 'i=0 gives [0] then [4]; i=1 gives [1] then [3].',
      explanation: `Mirror indexing produces ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 9. Even then odd 4-note phrase
  {
    const vials = pickUniqueArray(5);
    const seq = [0, 2, 1, 3];
    list.push({
      id: 'int-9',
      title: 'Syncopated Pair Loops',
      conceptTag: 'Sequential Loops',
      prompt: 'Play the first loop (evens < 4), then the second loop (odds < 4)!',
      dialogue: 'Two back-to-back loops create a syncopated 4-beat rhythm!',
      code: `for (int i = 0; i < 4; i += 2) chime(vials[i]);\nfor (int i = 1; i < 4; i += 2) chime(vials[i]);`,
      hint: 'First loop: [0] → [2]. Second loop: [1] → [3].',
      explanation: `Evens (<4) then odds (<4) chimes ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 10. Index-array indirection!
  {
    const vials = pickUniqueArray(5);
    const order = pickDistinctIndices(4);
    list.push({
      id: 'int-10',
      title: 'Indirect Index Array',
      conceptTag: 'vials[order[i]]',
      prompt: 'Use the order[] array to look up which 4 cylinders to chime!',
      dialogue: 'One array can store the indices of another: trace vials[order[i]]!',
      code: `int order[4] = {${order.join(', ')}};\nfor (int i = 0; i < 4; i++) {\n    chime(vials[order[i]]);\n}`,
      hint: `order[] directly lists the sequence: ${fmtSeq(order)}.`,
      explanation: `vials[order[i]] plays ${fmtSeq(order)}.`,
      vials,
      targetSequence: order,
    });
  }

  // 11. Modulo wrap-around (start at 3)
  {
    const vials = pickUniqueArray(5);
    const start = randInt(2, 4);
    const seq = [0, 1, 2, 3].map((k) => (start + k) % 5);
    list.push({
      id: 'int-11',
      title: 'Circular Modulo Wrap',
      conceptTag: 'Modulo (% 5)',
      prompt: `Trace (i + ${start}) % 5 as i runs 0..3 and play the 4 wrapping pipes!`,
      dialogue: 'Modulo % 5 wraps cleanly back to [0] after passing [4]—no out-of-bounds!',
      code: `for (int i = 0; i < 4; i++) {\n    chime(vials[(i + ${start}) % 5]);\n}`,
      hint: `Start at [${start}] and wrap around past [4] back to [0]: ${fmtSeq(seq)}.`,
      explanation: `(i + ${start}) % 5 for i = 0..3 yields ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 12. While-loop countdown
  {
    const vials = pickUniqueArray(5);
    const seq = [4, 3, 2, 1];
    list.push({
      id: 'int-12',
      title: 'While-Loop Cadence',
      conceptTag: 'While Traversal',
      prompt: 'Trace idx inside the while loop and strike the 4 pipes in order.',
      dialogue: 'A while-loop works just like a for-loop when you update idx inside the body!',
      code: `int idx = 4;\nwhile (idx >= 1) {\n    chime(vials[idx]);\n    idx--;\n}`,
      hint: 'idx chimes 4, then 3, then 2, then 1.',
      explanation: `The while loop steps down through ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 13. Repeat-anchor melody (0, 2, 0, 4)
  {
    const vials = pickUniqueArray(5);
    const a = randInt(0, 1);
    const b = randInt(2, 3);
    const seq = [a, b, a, 4];
    list.push({
      id: 'int-13',
      title: 'Pedal-Tone Refrain',
      conceptTag: 'Repeated Index Access',
      prompt: 'Play the 4-beat refrain—yes, the same pipe can chime twice!',
      dialogue: 'Reading an array element never removes it—you can access vials[i] as many times as you like!',
      code: `chime(vials[${a}]);\nchime(vials[${b}]);\nchime(vials[${a}]);\nchime(vials[4]);`,
      hint: `Tap ${fmtSeq(seq)} in order.`,
      explanation: `Arrays allow unlimited reads of any slot: ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 14. Linear search stop-at-target (4 steps: 0, 1, 2, 3)
  {
    const vials = pickUniqueArray(5);
    const targetVal = vials[3];
    const seq = [0, 1, 2, 3];
    list.push({
      id: 'int-14',
      title: 'Linear Search Sweep',
      conceptTag: 'Linear Search',
      prompt: `Play every pipe inspected until linear search finds target = ${targetVal}!`,
      dialogue: `It chimes each tube it inspects, and stops immediately once vials[i] == ${targetVal}.`,
      code: `int target = ${targetVal};\nfor (int i = 0; i < 5; i++) {\n    chime(vials[i]);\n    if (vials[i] == target) break;\n}`,
      hint: `Value ${targetVal} is in cylinder [3], so it inspects [0] → [1] → [2] → [3] and breaks!`,
      explanation: `Linear search checks ${fmtSeq(seq)} and breaks on finding ${targetVal}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 15. Skip the minimum value (play the other 4 left-to-right)
  {
    const vials = pickUniqueArray(5, 18, 92);
    let minIdx = 0;
    for (let i = 1; i < 5; i++) {
      if (vials[i] < vials[minIdx]) minIdx = i;
    }
    const seq = [0, 1, 2, 3, 4].filter((i) => i !== minIdx);
    list.push({
      id: 'int-15',
      title: 'Mute the Lowest Pipe',
      conceptTag: 'Min-Skip Traversal',
      prompt: 'Find the cylinder with the LOWEST value, skip it, and play the other 4 left-to-right!',
      dialogue: 'First find minIdx, then chime every pipe except minIdx in order.',
      code: `// minIdx holds the index of the smallest value\nfor (int i = 0; i < 5; i++) {\n    if (i != minIdx) chime(vials[i]);\n}`,
      hint: `The lowest value is ${vials[minIdx]} at [${minIdx}]. Tap the other 4: ${fmtSeq(seq)}.`,
      explanation: `minIdx is [${minIdx}] (${vials[minIdx]}), so the remaining 4 are ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  return list;
}

// ============================================================================
// ADVANCED (Blight · 20 Measures · 5-Potion Sequences)
// ============================================================================
function generateAdvancedEncounters(): ApothecaryEncounter[] {
  const list: ApothecaryEncounter[] = [];

  // 1. Full 5-pipe sweep
  {
    const vials = pickUniqueArray(5);
    const seq = [0, 1, 2, 3, 4];
    list.push({
      id: 'adv-1',
      title: 'Full Five-Pipe Scale',
      conceptTag: 'Full Traversal',
      prompt: 'Advanced measures play all 5 beats! Sweep the full array 0 → 4 in rhythm.',
      dialogue: 'Five crystal cylinders, five beats—perform the complete ascending array!',
      code: `for (int i = 0; i < 5; i++) {\n    chime(vials[i]);\n}`,
      hint: 'Tap [0] → [1] → [2] → [3] → [4].',
      explanation: `Full forward traversal visits ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 2. Full reverse 5-pipe sweep
  {
    const vials = pickUniqueArray(5);
    const seq = [4, 3, 2, 1, 0];
    list.push({
      id: 'adv-2',
      title: 'Full Reverse Scale',
      conceptTag: 'Reverse Full Sweep',
      prompt: 'Sweep all 5 crystal cylinders backward from [4] down to [0]!',
      dialogue: 'Reverse iteration from SIZE - 1 down to 0—feel the descending groove!',
      code: `for (int i = 4; i >= 0; i--) {\n    chime(vials[i]);\n}`,
      hint: 'Tap [4] → [3] → [2] → [1] → [0].',
      explanation: `Full reverse traversal chimes ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 3. Circular rotation shift by 2
  {
    const vials = pickUniqueArray(5);
    const seq = [2, 3, 4, 0, 1];
    list.push({
      id: 'adv-3',
      title: 'Rotated Array (+2)',
      conceptTag: 'Cyclic Rotation',
      prompt: 'Play all 5 cylinders rotated left by 2 using (i + 2) % 5!',
      dialogue: 'Cyclic rotation starts at [2] and wraps cleanly through [0] and [1].',
      code: `for (int i = 0; i < 5; i++) {\n    chime(vials[(i + 2) % 5]);\n}`,
      hint: 'Tap [2] → [3] → [4] → [0] → [1].',
      explanation: `(i + 2) % 5 for i = 0..4 visits ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 4. Evens then odds (all 5)
  {
    const vials = pickUniqueArray(5);
    const seq = [0, 2, 4, 1, 3];
    list.push({
      id: 'adv-4',
      title: 'Evens Then Odds',
      conceptTag: 'Partitioned Loops',
      prompt: 'Play all even indices first, followed by all odd indices!',
      dialogue: 'Two stride-2 loops partition the 5 tubes into evens [0,2,4] then odds [1,3].',
      code: `for (int i = 0; i < 5; i += 2) chime(vials[i]);\nfor (int i = 1; i < 5; i += 2) chime(vials[i]);`,
      hint: 'Evens: [0] → [2] → [4], then Odds: [1] → [3].',
      explanation: `Evens then odds yields ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 5. Two-pointer inward pinch (0, 4, 1, 3, 2)
  {
    const vials = pickUniqueArray(5);
    const seq = [0, 4, 1, 3, 2];
    list.push({
      id: 'adv-5',
      title: 'Inward Spiral Pinch',
      conceptTag: 'Two-Pointer Converge',
      prompt: 'Alternately strike left and right pointers as they converge on [2]!',
      dialogue: 'Start at the outer edges [0] and [4], then [1] and [3], finishing at center [2]!',
      code: `int l = 0, r = 4;\nwhile (l < r) { chime(vials[l++]); chime(vials[r--]); }\nchime(vials[l]);`,
      hint: 'Tap [0] → [4] → [1] → [3] → [2].',
      explanation: `Two pointers converging from ends to center play ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 6. Ascending value sort melody! (Lowest value -> Highest value)
  {
    const vials = pickUniqueArray(5, 14, 94);
    const seq = [0, 1, 2, 3, 4].sort((a, b) => vials[a] - vials[b]);
    list.push({
      id: 'adv-6',
      title: 'Ascending Sort Melody',
      conceptTag: 'Sorting Order',
      prompt: 'Tap all 5 cylinders from LOWEST elixir value to HIGHEST elixir value!',
      dialogue: 'Look at the numeric values above each tube—play them in ascending sorted order!',
      code: `// Play vials[] in ascending order of value:\n// smallest value first -> largest value last`,
      hint: `Order the values {${vials.join(', ')}} smallest to largest: ${fmtSeq(seq)}.`,
      explanation: `Sorted ascending by value: ${fmtSeq(seq)} (${seq.map((i) => vials[i]).join(' < ')}).`,
      vials,
      targetSequence: seq,
    });
  }

  // 7. Descending value sort melody! (Highest value -> Lowest value)
  {
    const vials = pickUniqueArray(5, 14, 94);
    const seq = [0, 1, 2, 3, 4].sort((a, b) => vials[b] - vials[a]);
    list.push({
      id: 'adv-7',
      title: 'Descending Sort Cadence',
      conceptTag: 'Reverse Sorting',
      prompt: 'Tap all 5 cylinders from HIGHEST elixir value down to LOWEST value!',
      dialogue: 'Now invert the sort: strike the tallest glowing elixir first and descend!',
      code: `// Play vials[] in descending order of value:\n// largest value first -> smallest value last`,
      hint: `Order largest to smallest: ${fmtSeq(seq)}.`,
      explanation: `Sorted descending by value: ${fmtSeq(seq)} (${seq.map((i) => vials[i]).join(' > ')}).`,
      vials,
      targetSequence: seq,
    });
  }

  // 8. Modulo stride by 2 (0, 2, 4, 1, 3) via (i * 2) % 5
  {
    const vials = pickUniqueArray(5);
    const seq = [0, 2, 4, 1, 3];
    list.push({
      id: 'adv-8',
      title: 'Star-Pentagram Stride',
      conceptTag: 'Modular Stride (i*2)%5',
      prompt: 'Compute (i * 2) % 5 for i = 0..4 and perform the 5-beat star pattern!',
      dialogue: 'Because 2 and 5 are coprime, (i * 2) % 5 visits every single cylinder exactly once!',
      code: `for (int i = 0; i < 5; i++) {\n    chime(vials[(i * 2) % 5]);\n}`,
      hint: '0%5=0, 2%5=2, 4%5=4, 6%5=1, 8%5=3.',
      explanation: `(i * 2) % 5 produces ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 9. Outward expansion from center [2]
  {
    const vials = pickUniqueArray(5);
    const seq = [2, 1, 3, 0, 4];
    list.push({
      id: 'adv-9',
      title: 'Center Ripple Expansion',
      conceptTag: 'Symmetric Offset',
      prompt: 'Start at center [2], then expand outward to [2-d] and [2+d]!',
      dialogue: 'Strike the center pipe [2], then its inner neighbors [1],[3], then outer edges [0],[4].',
      code: `chime(vials[2]);\nfor (int d = 1; d <= 2; d++) {\n    chime(vials[2 - d]);\n    chime(vials[2 + d]);\n}`,
      hint: '[2], then d=1 gives [1],[3], then d=2 gives [0],[4].',
      explanation: `Symmetric expansion chimes ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 10. 2D Matrix Flattened Row-Major Lookup!
  {
    const vials = pickUniqueArray(5);
    const seq = [0, 1, 2, 3, 4];
    list.push({
      id: 'adv-10',
      title: '2D Grid Row-Major Map',
      conceptTag: '2D grid[r][c]',
      prompt: 'Trace the 2D index table grid[r][c] in row-major order and play the 5 tubes!',
      dialogue: 'Outer loop walks rows r=0..1, inner loop walks cols—play each grid[r][c] index!',
      code: `int grid[2][3] = {{0, 1, 2}, {3, 4, -1}};\nfor (int r = 0; r < 2; r++)\n  for (int c = 0; c < 3; c++)\n    if (grid[r][c] >= 0) chime(vials[grid[r][c]]);`,
      hint: 'Row 0 has 0, 1, 2; Row 1 has 3, 4 (skip -1).',
      explanation: `Row-major traversal plays ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 11. 2D Matrix Column-Major Lookup!
  {
    const vials = pickUniqueArray(5);
    const seq = [0, 3, 1, 4, 2];
    list.push({
      id: 'adv-11',
      title: '2D Column-Major Sweep',
      conceptTag: '2D Column Traversal',
      prompt: 'Outer loop is COLUMN c, inner loop is ROW r! Play the 5 indices column-by-column.',
      dialogue: 'Watch the loop order: c is outside, r is inside—read down each column!',
      code: `int grid[2][3] = {{0, 1, 2}, {3, 4, -1}};\nfor (int c = 0; c < 3; c++)\n  for (int r = 0; r < 2; r++)\n    if (grid[r][c] >= 0) chime(vials[grid[r][c]]);`,
      hint: 'Col 0: [0],[3]; Col 1: [1],[4]; Col 2: [2].',
      explanation: `Column-major traversal plays ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 12. Cyclic shift by 4 (start at last element)
  {
    const vials = pickUniqueArray(5);
    const seq = [4, 0, 1, 2, 3];
    list.push({
      id: 'adv-12',
      title: 'Right-Rotated Array',
      conceptTag: 'Right Rotation',
      prompt: 'Play the 5-pipe array rotated right by 1: (i + 4) % 5!',
      dialogue: 'Index [4] moves to the front, followed by [0] → [1] → [2] → [3]!',
      code: `for (int i = 0; i < 5; i++) {\n    chime(vials[(i + 4) % 5]);\n}`,
      hint: 'Start at [4], then wrap to [0] → [1] → [2] → [3].',
      explanation: `(i + 4) % 5 chimes ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 13. Odds then evens
  {
    const vials = pickUniqueArray(5);
    const seq = [1, 3, 0, 2, 4];
    list.push({
      id: 'adv-13',
      title: 'Odds Then Evens',
      conceptTag: 'Split Parity Sweep',
      prompt: 'Play the odd-indexed cylinders first, then the even-indexed cylinders!',
      dialogue: 'Start with [1] and [3], then sweep [0], [2], and [4]!',
      code: `for (int i = 1; i < 5; i += 2) chime(vials[i]);\nfor (int i = 0; i < 5; i += 2) chime(vials[i]);`,
      hint: 'Odds: [1] → [3], then Evens: [0] → [2] → [4].',
      explanation: `Odds then evens plays ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 14. Post-swap index map (swap 0 & 4 in idx[])
  {
    const vials = pickUniqueArray(5);
    const seq = [4, 1, 2, 3, 0];
    list.push({
      id: 'adv-14',
      title: 'Swapped Endpoints',
      conceptTag: 'In-Place Swap',
      prompt: 'After swapping idx[0] and idx[4] with temp, play the 5 pipes in order!',
      dialogue: 'The two endpoints trade places while [1], [2], [3] stay put!',
      code: `int idx[5] = {0, 1, 2, 3, 4};\nint temp = idx[0]; idx[0] = idx[4]; idx[4] = temp;\nfor (int i = 0; i < 5; i++) chime(vials[idx[i]]);`,
      hint: 'idx[] becomes {4, 1, 2, 3, 0}.',
      explanation: `Swapping endpoints turns the sequence into ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 15. Adjacent pair swap (0<->1, 2<->3)
  {
    const vials = pickUniqueArray(5);
    const seq = [1, 0, 3, 2, 4];
    list.push({
      id: 'adv-15',
      title: 'Pairwise Swap Cadence',
      conceptTag: 'Adjacent Swaps',
      prompt: 'Adjacent pairs (0,1) and (2,3) swap places—play all 5 resulting indices!',
      dialogue: 'Every pair flips: [0,1] becomes [1,0], [2,3] becomes [3,2], and [4] finishes!',
      code: `int idx[5] = {0, 1, 2, 3, 4};\nswap(idx[0], idx[1]);\nswap(idx[2], idx[3]);\nfor (int i = 0; i < 5; i++) chime(vials[idx[i]]);`,
      hint: 'Tap [1] → [0] → [3] → [2] → [4].',
      explanation: `Pairwise swaps produce ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 16. Palindrome bounce (0, 1, 2, 1, 0)
  {
    const vials = pickUniqueArray(5);
    const seq = [0, 1, 2, 1, 0];
    list.push({
      id: 'adv-16',
      title: 'Palindrome Echo',
      conceptTag: 'Bounce Traversal',
      prompt: 'Climb up 0 → 1 → 2, then bounce back down 1 → 0!',
      dialogue: 'Two loops create a symmetrical 5-note musical arch!',
      code: `for (int i = 0; i <= 2; i++) chime(vials[i]);\nfor (int i = 1; i >= 0; i--) chime(vials[i]);`,
      hint: 'Tap [0] → [1] → [2] → [1] → [0].',
      explanation: `Up to [2] and back down to [0] plays ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 17. Reverse modular stride (i * 3) % 5
  {
    const vials = pickUniqueArray(5);
    const seq = [0, 3, 1, 4, 2];
    list.push({
      id: 'adv-17',
      title: 'Triple-Step Modulo',
      conceptTag: 'Modular Stride (i*3)%5',
      prompt: 'Trace (i * 3) % 5 for i = 0..4 and strike all 5 cylinders!',
      dialogue: 'Multiply i by 3 and take remainder mod 5 on each beat!',
      code: `for (int i = 0; i < 5; i++) {\n    chime(vials[(i * 3) % 5]);\n}`,
      hint: '0%5=0, 3%5=3, 6%5=1, 9%5=4, 12%5=2.',
      explanation: `(i * 3) % 5 produces ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 18. 2D Snake / Zig-Zag Row Traversal
  {
    const vials = pickUniqueArray(5);
    const seq = [0, 1, 2, 4, 3];
    list.push({
      id: 'adv-18',
      title: '2D Zig-Zag Matrix',
      conceptTag: '2D Alternating Row',
      prompt: 'Row 0 sweeps left-to-right, Row 1 sweeps right-to-left! Play all 5 indices.',
      dialogue: 'Even rows go forward, odd rows reverse—trace the zig-zag!',
      code: `int grid[2][3] = {{0, 1, 2}, {3, 4, -1}};\n// Row 0 left->right: 0, 1, 2\n// Row 1 right->left (skip -1): 4, 3`,
      hint: 'Row 0 gives [0] → [1] → [2]; Row 1 reversed gives [4] → [3].',
      explanation: `Zig-zag row traversal chimes ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  // 19. High-to-Low custom order array
  {
    const vials = pickUniqueArray(5);
    const order = pickDistinctIndices(5);
    list.push({
      id: 'adv-19',
      title: 'Blight Cipher Melody',
      conceptTag: 'Indirect Permutation',
      prompt: 'Decode the 5-element permutation array key[] and play vials[key[i]]!',
      dialogue: 'Follow every element of key[] from index 0 to 4 to unlock the chord.',
      code: `int key[5] = {${order.join(', ')}};\nfor (int i = 0; i < 5; i++) {\n    chime(vials[key[i]]);\n}`,
      hint: `key[] gives the exact order: ${fmtSeq(order)}.`,
      explanation: `vials[key[i]] plays ${fmtSeq(order)}.`,
      vials,
      targetSequence: order,
    });
  }

  // 20. Grand Finale: Back-Half then Front-Half (3, 4, 0, 1, 2)
  {
    const vials = pickUniqueArray(5);
    const seq = [3, 4, 0, 1, 2];
    list.push({
      id: 'adv-20',
      title: 'Conservatory Finale',
      conceptTag: 'Split-Array Synthesis',
      prompt: 'Final measure! Play the back half [3..4], then the front half [0..2]!',
      dialogue: 'Bring the entire Potion-Organ into celestial harmony on this final 5-beat phrase!',
      code: `for (int i = 3; i < 5; i++) chime(vials[i]);\nfor (int i = 0; i < 3; i++) chime(vials[i]);`,
      hint: 'Back half: [3] → [4], then Front half: [0] → [1] → [2].',
      explanation: `Back half then front half completes the finale: ${fmtSeq(seq)}.`,
      vials,
      targetSequence: seq,
    });
  }

  return list;
}

export function generateArrayApothecaryRun(tier: GameDifficultyTier): ApothecaryEncounter[] {
  if (tier === 'easy') return generateEasyEncounters();
  if (tier === 'intermediate') return generateIntermediateEncounters();
  return generateAdvancedEncounters();
}
