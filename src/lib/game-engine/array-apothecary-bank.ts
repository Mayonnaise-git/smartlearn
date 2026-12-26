import type { GameDifficultyTier } from '@/lib/game-engine/types';

export type ApothecaryInputMode = 'tap_vial' | 'tap_sequence' | 'multiple_choice' | 'tap_matrix';

export interface ApothecaryTierConfig {
  tier: GameDifficultyTier;
  label: string;
  subtitle: string;
  bpm: number;
  encounterCount: number;
  stageBgCursed: string;
  stageBgPurified: string;
  accentHex: string;
  cloCode: string;
}

export const APOTHECARY_TIERS: Record<GameDifficultyTier, ApothecaryTierConfig> = {
  easy: {
    tier: 'easy',
    label: 'Dusk Conservatory',
    subtitle: '1D Zero-Based Indexing, Chords & Bounds Safety',
    bpm: 100,
    encounterCount: 6,
    stageBgCursed: '/images/array-apothecary/stage-dusk.png',
    stageBgPurified: '/images/array-apothecary/stage-eden.png',
    accentHex: '#38bdf8',
    cloCode: 'CP1-CLO5 · 1D Arrays & Bounds',
  },
  intermediate: {
    tier: 'intermediate',
    label: 'Dread Conservatory',
    subtitle: 'For-Loop Rhythm Sequences, Min/Max & Search',
    bpm: 112,
    encounterCount: 7,
    stageBgCursed: '/images/array-apothecary/stage-dread.png',
    stageBgPurified: '/images/array-apothecary/stage-eden.png',
    accentHex: '#fb923c',
    cloCode: 'CP1-CLO5 · Loop Traversal & Algorithms',
  },
  advanced: {
    tier: 'advanced',
    label: 'Blight Conservatory',
    subtitle: '2D Matrix Organ grid[r][c] & Nested Loops',
    bpm: 120,
    encounterCount: 8,
    stageBgCursed: '/images/array-apothecary/stage-blight.png',
    stageBgPurified: '/images/array-apothecary/stage-eden.png',
    accentHex: '#c084fc',
    cloCode: 'CP1-CLO5 · 2D Matrices & Nested Loops',
  },
};

export interface ApothecaryEncounter {
  id: string;
  title: string;
  conceptTag: string;
  inputMode: ApothecaryInputMode;
  prompt: string;
  dialogue: string;
  code: string;
  hint: string;
  explanation: string;
  /** 1D organ vials (always length 5 for 1D encounters) */
  vials: number[];
  /** Optional 2D matrix for Advanced matrix encounters (3x4) */
  matrix?: number[][];
  /** For tap_vial: 0..4, or -1 if the answer is OUT OF BOUNDS (Mute Damper) */
  targetVialIndex?: number;
  /** For tap_sequence: ordered list of vial indices (0..4) to tap in rhythm! */
  targetSequence?: number[];
  /** For tap_matrix: { row, col } or null if OUT OF BOUNDS (Mute Damper) */
  targetCell?: { row: number; col: number } | null;
  /** Whether Mute Damper (Out-of-Bounds) button should be shown as an interactive choice */
  allowMuteDamper?: boolean;
  /** Indices swept by the golden sequencer light-bar on resolution */
  sweepIndices: number[];
  /** For multiple_choice mode (numeric/computed answers only) */
  options?: string[];
  correctOptionIndex?: number;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickUniqueArray(len: number, min = 10, max = 95): number[] {
  const set = new Set<number>();
  while (set.size < len) {
    set.add(randInt(min, max));
  }
  return Array.from(set);
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildChoiceOptions(correct: string, distractors: string[]): {
  options: string[];
  correctOptionIndex: number;
} {
  const uniqueDistractors = Array.from(new Set(distractors.filter((d) => d !== correct))).slice(0, 3);
  const combined = shuffle([correct, ...uniqueDistractors]);
  return {
    options: combined,
    correctOptionIndex: combined.indexOf(correct),
  };
}

// ── EASY (Dusk): 1D Zero-Based Indexing, 2-Note Chords & Bounds Safety ─────────
function generateEasyEncounters(): ApothecaryEncounter[] {
  const list: ApothecaryEncounter[] = [];

  // 1. Direct zero-based index tap
  {
    const vials = pickUniqueArray(5, 18, 92);
    const idx = randInt(0, 4);
    list.push({
      id: 'easy-direct-idx',
      title: 'Zero-Index Chime',
      conceptTag: 'Zero-Based Indexing',
      inputMode: 'tap_vial',
      prompt: `Strike the crystal cylinder accessed by vials[${idx}] as the golden ring snaps to the rim.`,
      dialogue: `Remember: C++ arrays begin at [0], never [1]! Tap vials[${idx}] on the beat.`,
      code: `int vials[5] = {${vials.join(', ')}};\nchime(vials[${idx}]);`,
      hint: `Count from left to right starting at 0: vials[0] is ${vials[0]}, vials[1] is ${vials[1]}, ...`,
      explanation: `vials[${idx}] accesses index ${idx}, ringing elixir level ${vials[idx]}.`,
      vials,
      targetVialIndex: idx,
      allowMuteDamper: true,
      sweepIndices: [idx],
    });
  }

  // 2. Two-note musical chord sequence! (tap_sequence)
  {
    const vials = pickUniqueArray(5, 16, 90);
    const first = 0;
    const second = randInt(2, 4);
    list.push({
      id: 'easy-chord-play',
      title: 'Two-Pipe Harmonic Cadence',
      conceptTag: 'Indexed Sequence',
      inputMode: 'tap_sequence',
      prompt: `Play the 2-note phrase in order: tap vials[${first}], then vials[${second}] on the beat!`,
      dialogue: `Perform both notes in rhythm! First strike [${first}], then strike [${second}].`,
      code: `int vials[5] = {${vials.join(', ')}};\nchime(vials[${first}]);\nchime(vials[${second}]);`,
      hint: `Tap cylinder [${first}] first, then cylinder [${second}] second!`,
      explanation: `The phrase plays vials[${first}] (${vials[first]}) followed by vials[${second}] (${vials[second]}).`,
      vials,
      targetSequence: [first, second],
      allowMuteDamper: false,
      sweepIndices: [first, second],
    });
  }

  // 3. First or Last element (size - 1)
  {
    const vials = pickUniqueArray(5, 18, 90);
    const askLast = Math.random() > 0.35;
    const target = askLast ? 4 : 0;
    list.push({
      id: 'easy-edge-idx',
      title: askLast ? 'Final Pipe Index' : 'Origin Pipe Index',
      conceptTag: 'size - 1 Boundary',
      inputMode: 'tap_vial',
      prompt: askLast
        ? 'Tap the LAST valid crystal cylinder in int vials[5].'
        : 'Tap the FIRST valid crystal cylinder in int vials[5].',
      dialogue: askLast
        ? 'An organ of size 5 ends at index size - 1. Which crystal tube is the final valid slot?'
        : 'Every C++ array melody begins at the very first index. Strike it!',
      code: askLast
        ? `const int SIZE = 5;\nint vials[SIZE] = {${vials.join(', ')}};\nchime(vials[SIZE - 1]);`
        : `const int SIZE = 5;\nint vials[SIZE] = {${vials.join(', ')}};\nchime(vials[0]);`,
      hint: askLast
        ? 'With SIZE = 5, valid indices are 0, 1, 2, 3, 4 — so SIZE - 1 is 4.'
        : 'The first slot of any C++ array is always index 0.',
      explanation: askLast
        ? `Because indexing starts at 0, the last element of a 5-element array is vials[4] (${vials[4]}).`
        : `The first element is always vials[0] (${vials[0]}).`,
      vials,
      targetVialIndex: target,
      allowMuteDamper: true,
      sweepIndices: [target],
    });
  }

  // 4. Out-of-bounds trap! (Mute Damper)
  {
    const vials = pickUniqueArray(5, 20, 88);
    const badIdx = Math.random() > 0.4 ? 5 : -1;
    list.push({
      id: 'easy-oob-trap',
      title: 'Dissonant Overflow Trap',
      conceptTag: 'Out-of-Bounds Safety',
      inputMode: 'tap_vial',
      prompt: `Check the index carefully! Tap the target cylinder — OR clamp MUTE DAMPER [X] if OUT OF BOUNDS!`,
      dialogue: `Watch out! Striking outside [0]..[4] shatters the organ glass. Clamp the Mute Damper if unsafe!`,
      code: `int vials[5] = {${vials.join(', ')}};\nchime(vials[${badIdx}]); // Safe or shatter?`,
      hint: `Valid indices for vials[5] are strictly 0 through 4. Is ${badIdx} inside [0..4]?`,
      explanation: `vials[${badIdx}] is OUT OF BOUNDS! Valid indices for size 5 are 0..4. Clamping the Mute Damper prevented undefined behavior.`,
      vials,
      targetVialIndex: -1,
      allowMuteDamper: true,
      sweepIndices: [0, 1, 2, 3, 4],
    });
  }

  // 5. Variable index expression (pos + 1 or pos - 1)
  {
    const vials = pickUniqueArray(5, 14, 94);
    const base = randInt(1, 3);
    const delta = Math.random() > 0.5 ? 1 : -1;
    const target = base + delta;
    const expr = delta > 0 ? 'pos + 1' : 'pos - 1';
    list.push({
      id: 'easy-expr-idx',
      title: 'Computed Index Harmony',
      conceptTag: 'Index Expressions',
      inputMode: 'tap_vial',
      prompt: `Evaluate the index expression and strike the crystal cylinder that rings.`,
      dialogue: `Indices can be computed dynamically from variables. Trace pos carefully!`,
      code: `int vials[5] = {${vials.join(', ')}};\nint pos = ${base};\nchime(vials[${expr}]);`,
      hint: `Substitute pos = ${base} into ${expr} to get index ${target}.`,
      explanation: `pos is ${base}, so ${expr} evaluates to ${target}, ringing vials[${target}] (${vials[target]}).`,
      vials,
      targetVialIndex: target,
      allowMuteDamper: true,
      sweepIndices: [base, target],
    });
  }

  // 6. Value readout after element update (multiple choice — numeric value)
  {
    const vials = pickUniqueArray(5, 15, 70);
    const idx = randInt(1, 3);
    const addVal = randInt(5, 18);
    const updated = vials[idx] + addVal;
    const { options, correctOptionIndex } = buildChoiceOptions(`${updated}`, [
      `${vials[idx]}`,
      `${vials[idx - 1] + addVal}`,
      `${vials[idx + 1] + addVal}`,
      `${updated + 10}`,
    ]);
    list.push({
      id: 'easy-mutate-val',
      title: 'Elixir Refill Mutation',
      conceptTag: 'Array Element Update',
      inputMode: 'multiple_choice',
      prompt: `What value is printed after refilling vials[${idx}]?`,
      dialogue: `You can overwrite any array slot in place using its index. What does vials[${idx}] hold now?`,
      code: `int vials[5] = {${vials.join(', ')}};\nvials[${idx}] += ${addVal};\ncout << vials[${idx}];`,
      hint: `vials[${idx}] starts at ${vials[idx]}. Add ${addVal} to that exact slot.`,
      explanation: `vials[${idx}] began at ${vials[idx]} and += ${addVal} updates it in place to ${updated}.`,
      vials,
      sweepIndices: [idx],
      options,
      correctOptionIndex,
    });
  }

  return list;
}

// ── INTERMEDIATE (Dread): Multi-Tap For-Loop Sequences, Min/Max & Search ───────
function generateIntermediateEncounters(): ApothecaryEncounter[] {
  const list: ApothecaryEncounter[] = [];

  // 1. Perform forward for-loop sequence in rhythm! (tap_sequence)
  {
    const vials = pickUniqueArray(5, 18, 92);
    list.push({
      id: 'int-forward-loop',
      title: 'Three-Beat Loop Arpeggio',
      conceptTag: 'For-Loop Sequence',
      inputMode: 'tap_sequence',
      prompt: 'Perform the loop in rhythm! Tap each crystal cylinder visited by i = 0; i < 3; i++.',
      dialogue: 'Trace the loop beat by beat: strike each tube in the exact order the loop visits it!',
      code: `int vials[5] = {${vials.join(', ')}};\nfor (int i = 0; i < 3; i++) {\n    chime(vials[i]);\n}`,
      hint: 'i takes values 0, then 1, then 2 (stops before 3). Tap [0] → [1] → [2]!',
      explanation: 'for (int i = 0; i < 3; i++) visits indices [0], [1], and [2] in order.',
      vials,
      targetSequence: [0, 1, 2],
      allowMuteDamper: false,
      sweepIndices: [0, 1, 2],
    });
  }

  // 2. Find MAX index via tap_vial!
  {
    const vials = pickUniqueArray(5, 15, 95);
    let maxIdx = 0;
    for (let i = 1; i < vials.length; i++) {
      if (vials[i] > vials[maxIdx]) maxIdx = i;
    }
    list.push({
      id: 'int-max-tap',
      title: 'Highest Pitch Locator',
      conceptTag: 'Max Element Traversal',
      inputMode: 'tap_vial',
      prompt: 'Trace the loop and tap the crystal cylinder stored in bestIdx at the end!',
      dialogue: 'The sequencer compares every vial to the highest pitch so far. Which tube wins?',
      code: `int vials[5] = {${vials.join(', ')}};\nint bestIdx = 0;\nfor (int i = 1; i < 5; i++) {\n    if (vials[i] > vials[bestIdx]) bestIdx = i;\n}\nchime(vials[bestIdx]);`,
      hint: `Find the largest number among {${vials.join(', ')}} and tap its cylinder.`,
      explanation: `The highest value is ${vials[maxIdx]} at index [${maxIdx}], so bestIdx ends at ${maxIdx}.`,
      vials,
      targetVialIndex: maxIdx,
      allowMuteDamper: false,
      sweepIndices: [0, 1, 2, 3, 4],
    });
  }

  // 3. Perform step-by-2 loop in rhythm! (tap_sequence)
  {
    const vials = pickUniqueArray(5, 20, 90);
    list.push({
      id: 'int-step-two',
      title: 'Even-Index Syncopation',
      conceptTag: 'Loop Stride (i += 2)',
      inputMode: 'tap_sequence',
      prompt: 'Perform the syncopated loop in rhythm! Tap each cylinder visited by i += 2.',
      dialogue: 'Watch the stride: i += 2 skips every odd tube! Play the exact sequence of pipes.',
      code: `int vials[5] = {${vials.join(', ')}};\nfor (int i = 0; i < 5; i += 2) {\n    chime(vials[i]);\n}`,
      hint: 'i starts at 0, jumps by +2 to 2, then +2 to 4. Tap [0] → [2] → [4]!',
      explanation: 'Stepping by i += 2 visits indices [0], [2], and [4] before 6 fails i < 5.',
      vials,
      targetSequence: [0, 2, 4],
      allowMuteDamper: false,
      sweepIndices: [0, 2, 4],
    });
  }

  // 4. Off-by-one loop bound trap! (Mute Damper)
  {
    const vials = pickUniqueArray(5, 20, 88);
    list.push({
      id: 'int-oob-loop',
      title: 'Off-By-One Loop Surge',
      conceptTag: 'Loop Bounds Safety',
      inputMode: 'tap_vial',
      prompt: 'Inspect the loop condition! Tap the last visited pipe — OR clamp MUTE DAMPER [X] if OUT OF BOUNDS!',
      dialogue: 'Watch that <= operator closely! Does i <= 5 stay inside vials[5], or shatter the organ?',
      code: `int vials[5] = {${vials.join(', ')}};\nfor (int i = 0; i <= 5; i++) {\n    chime(vials[i]);\n}`,
      hint: 'When i reaches 5, i <= 5 is still true — accessing vials[5]!',
      explanation: 'i <= 5 attempts to access vials[5], which is OUT OF BOUNDS for a size-5 array. Always use i < 5!',
      vials,
      targetVialIndex: -1,
      allowMuteDamper: true,
      sweepIndices: [0, 1, 2, 3, 4],
    });
  }

  // 5. Perform reverse loop in rhythm! (tap_sequence)
  {
    const vials = pickUniqueArray(5, 16, 88);
    list.push({
      id: 'int-reverse-sweep',
      title: 'Reverse Cadence Sweep',
      conceptTag: 'Reverse Loop (i--)',
      inputMode: 'tap_sequence',
      prompt: 'Play the descending melody in rhythm! Tap each tube visited from i = 4 down to 2.',
      dialogue: 'Now the sequencer marches backward! Strike the tubes in descending index order.',
      code: `int vials[5] = {${vials.join(', ')}};\nfor (int i = 4; i >= 2; i--) {\n    chime(vials[i]);\n}`,
      hint: 'i takes values 4, then 3, then 2. Tap [4] → [3] → [2]!',
      explanation: 'The reverse loop chimes vials[4], vials[3], and vials[2] in descending order.',
      vials,
      targetSequence: [4, 3, 2],
      allowMuteDamper: false,
      sweepIndices: [4, 3, 2],
    });
  }

  // 6. Linear search target tap
  {
    const vials = pickUniqueArray(5, 15, 90);
    const targetIdx = randInt(1, 4);
    const targetVal = vials[targetIdx];
    list.push({
      id: 'int-linear-search',
      title: 'Linear Resonance Search',
      conceptTag: 'Linear Search',
      inputMode: 'tap_vial',
      prompt: `The loop searches for target = ${targetVal}. Tap the cylinder where foundIdx stops!`,
      dialogue: `Linear search scans left-to-right until vials[i] == ${targetVal}, then breaks immediately.`,
      code: `int vials[5] = {${vials.join(', ')}};\nint target = ${targetVal}, foundIdx = -1;\nfor (int i = 0; i < 5; i++) {\n    if (vials[i] == target) { foundIdx = i; break; }\n}`,
      hint: `Find which cylinder holds ${targetVal} and tap it!`,
      explanation: `vials[${targetIdx}] equals ${targetVal}, so foundIdx is set to ${targetIdx} and the loop breaks.`,
      vials,
      targetVialIndex: targetIdx,
      allowMuteDamper: false,
      sweepIndices: Array.from({ length: targetIdx + 1 }, (_, k) => k),
    });
  }

  // 7. Count elements matching condition (multiple choice — numeric count)
  {
    const vials = [18, 62, 45, 74, 29];
    const threshold = 50;
    const count = vials.filter((v) => v >= threshold).length;
    const { options, correctOptionIndex } = buildChoiceOptions(`${count}`, [
      `${count + 1}`,
      `${count - 1}`,
      `${vials.length}`,
      `0`,
    ]);
    list.push({
      id: 'int-count-if',
      title: 'High-Resonance Counter',
      conceptTag: 'Filtered Traversal',
      inputMode: 'multiple_choice',
      prompt: `How many cylinders increment count (vials[i] >= ${threshold})?`,
      dialogue: `Count every pipe whose elixir level is at least ${threshold}.`,
      code: `int vials[5] = {${vials.join(', ')}};\nint count = 0;\nfor (int i = 0; i < 5; i++) {\n    if (vials[i] >= ${threshold}) count++;\n}\ncout << count;`,
      hint: `Check each value: 18 (no), 62 (yes), 45 (no), 74 (yes), 29 (no).`,
      explanation: `Only 62 and 74 are >= ${threshold}, so count equals ${count}.`,
      vials,
      sweepIndices: [0, 1, 2, 3, 4],
      options,
      correctOptionIndex,
    });
  }

  return list;
}

// ── ADVANCED (Blight): 2D Matrix Organ grid[r][c] & Nested Loops ───────────────
function generateAdvancedEncounters(): ApothecaryEncounter[] {
  const list: ApothecaryEncounter[] = [];

  // 1. Direct 2D matrix tap_matrix
  {
    const matrix = [
      pickUniqueArray(4, 15, 45),
      pickUniqueArray(4, 46, 75),
      pickUniqueArray(4, 76, 98),
    ];
    const r = randInt(0, 2);
    const c = randInt(0, 3);
    list.push({
      id: 'adv-2d-direct',
      title: '2D Matrix Chime [r][c]',
      conceptTag: '2D Array Indexing',
      inputMode: 'tap_matrix',
      prompt: `Tap the exact crystal cell accessed by grid[${r}][${c}] on the 3×4 Matrix Organ!`,
      dialogue: `First bracket is ROW (0..2), second bracket is COLUMN (0..3). Strike grid[${r}][${c}]!`,
      code: `int grid[3][4] = {\n  {${matrix[0].join(', ')}},\n  {${matrix[1].join(', ')}},\n  {${matrix[2].join(', ')}}\n};\nchime(grid[${r}][${c}]);`,
      hint: `Go to Row ${r} (from top), then Column ${c} (from left): value ${matrix[r][c]}.`,
      explanation: `grid[${r}][${c}] selects row ${r}, column ${c}, which holds ${matrix[r][c]}.`,
      vials: matrix[r].concat([50]),
      matrix,
      targetCell: { row: r, col: c },
      allowMuteDamper: true,
      sweepIndices: [r * 4 + c],
    });
  }

  // 2. 2D Out-of-bounds trap! (Mute Damper)
  {
    const matrix = [
      [14, 28, 42, 56],
      [21, 35, 49, 63],
      [30, 44, 58, 72],
    ];
    const badCol = 4;
    list.push({
      id: 'adv-2d-oob',
      title: 'Matrix Column Overflow',
      conceptTag: '2D Bounds Safety',
      inputMode: 'tap_matrix',
      prompt: `Tap grid[1][${badCol}] — OR clamp MUTE DAMPER [X] if that cell is OUT OF BOUNDS!`,
      dialogue: `A 3×4 matrix has 3 rows (0..2) and 4 columns (0..3). Does column ${badCol} exist?`,
      code: `int grid[3][4]; // rows 0..2, cols 0..3\nchime(grid[1][${badCol}]); // Safe or shatter?`,
      hint: `Valid column indices for grid[3][4] are 0, 1, 2, and 3.`,
      explanation: `Column ${badCol} is OUT OF BOUNDS on a 3×4 matrix! Valid columns are 0..3.`,
      vials: [14, 28, 42, 56, 70],
      matrix,
      targetCell: null,
      allowMuteDamper: true,
      sweepIndices: [4, 5, 6, 7],
    });
  }

  // 3. Row sum with single loop over fixed row
  {
    const matrix = [
      [12, 18, 25, 15],
      [20, 30, 10, 24],
      [16, 22, 14, 28],
    ];
    const r = randInt(0, 2);
    const sum = matrix[r].reduce((a, b) => a + b, 0);
    const otherR = (r + 1) % 3;
    const { options, correctOptionIndex } = buildChoiceOptions(`${sum}`, [
      `${matrix[otherR].reduce((a, b) => a + b, 0)}`,
      `${sum - matrix[r][3]}`,
      `${matrix[0][r] + matrix[1][r] + matrix[2][r]}`,
      `${sum + 12}`,
    ]);
    list.push({
      id: 'adv-row-sum',
      title: 'Horizontal Row Resonance',
      conceptTag: '2D Row Traversal',
      inputMode: 'multiple_choice',
      prompt: `What is the final value of rowSum across Row ${r}?`,
      dialogue: `Keeping row = ${r} fixed while c sweeps 0..3 sums the entire row!`,
      code: `int rowSum = 0;\nfor (int c = 0; c < 4; c++) {\n    rowSum += grid[${r}][c];\n}\ncout << rowSum;`,
      hint: `Add all 4 cells in Row ${r}: ${matrix[r].join(' + ')}.`,
      explanation: `Row ${r} sums to ${matrix[r].join(' + ')} = ${sum}.`,
      vials: matrix[r].concat([50]),
      matrix,
      sweepIndices: [r * 4, r * 4 + 1, r * 4 + 2, r * 4 + 3],
      options,
      correctOptionIndex,
    });
  }

  // 4. Column sum across all 3 rows
  {
    const matrix = [
      [15, 22, 18, 30],
      [25, 14, 32, 12],
      [10, 28, 20, 18],
    ];
    const c = randInt(0, 3);
    const colSum = matrix[0][c] + matrix[1][c] + matrix[2][c];
    const { options, correctOptionIndex } = buildChoiceOptions(`${colSum}`, [
      `${matrix[0][c] + matrix[1][c]}`,
      `${matrix[0].reduce((a, b) => a + b, 0)}`,
      `${colSum + 10}`,
      `${colSum - 8}`,
    ]);
    list.push({
      id: 'adv-col-sum',
      title: 'Vertical Column Chord',
      conceptTag: '2D Column Traversal',
      inputMode: 'multiple_choice',
      prompt: `What is colSum after sweeping vertically down Column ${c}?`,
      dialogue: `Here the loop varies row r = 0..2 while holding column ${c} constant!`,
      code: `int colSum = 0;\nfor (int r = 0; r < 3; r++) {\n    colSum += grid[r][${c}];\n}\ncout << colSum;`,
      hint: `Add Column ${c} top-to-bottom: ${matrix[0][c]} + ${matrix[1][c]} + ${matrix[2][c]}.`,
      explanation: `grid[0][${c}] (${matrix[0][c]}) + grid[1][${c}] (${matrix[1][c]}) + grid[2][${c}] (${matrix[2][c]}) = ${colSum}.`,
      vials: [matrix[0][c], matrix[1][c], matrix[2][c], 40, 50],
      matrix,
      sweepIndices: [c, 4 + c, 8 + c],
      options,
      correctOptionIndex,
    });
  }

  // 5. Find MAX cell in 2D matrix (tap_matrix)
  {
    const matrix = [
      [24, 51, 38, 62],
      [47, 89, 33, 55],
      [19, 64, 77, 41],
    ];
    const peakR = randInt(0, 2);
    const peakC = randInt(0, 3);
    matrix[peakR][peakC] = 96;
    list.push({
      id: 'adv-2d-max',
      title: 'Nested Peak Finder',
      conceptTag: 'Nested Loop Max',
      inputMode: 'tap_matrix',
      prompt: 'Trace the nested loop and tap the cell (bestR, bestC) holding the highest value!',
      dialogue: 'Two nested loops inspect every crystal in the 3×4 matrix. Tap the loudest crystal!',
      code: `int bestR = 0, bestC = 0;\nfor (int r = 0; r < 3; r++) {\n  for (int c = 0; c < 4; c++) {\n    if (grid[r][c] > grid[bestR][bestC]) { bestR = r; bestC = c; }\n  }\n}`,
      hint: `Scan the 3×4 matrix for the largest value (${matrix[peakR][peakC]}) and tap it!`,
      explanation: `The maximum value is 96 at grid[${peakR}][${peakC}].`,
      vials: [24, 51, 89, 77, 96],
      matrix,
      targetCell: { row: peakR, col: peakC },
      allowMuteDamper: false,
      sweepIndices: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    });
  }

  // 6. Total iterations of nested loop
  {
    const matrix = [
      [10, 20, 30, 40],
      [15, 25, 35, 45],
      [22, 32, 42, 52],
    ];
    const { options, correctOptionIndex } = buildChoiceOptions('12 chimes', [
      '7 chimes',
      '9 chimes',
      '16 chimes',
      '6 chimes',
    ]);
    list.push({
      id: 'adv-nested-count',
      title: 'Nested Beat Count',
      conceptTag: 'Nested Loop Complexity',
      inputMode: 'multiple_choice',
      prompt: 'How many total times does chime(grid[r][c]) execute?',
      dialogue: 'Each outer row runs the entire inner column loop from 0 to 3.',
      code: `for (int r = 0; r < 3; r++) {\n    for (int c = 0; c < 4; c++) {\n        chime(grid[r][c]);\n    }\n}`,
      hint: 'Multiply outer iterations (3) by inner iterations (4).',
      explanation: '3 rows × 4 columns = 12 total executions.',
      vials: [10, 20, 30, 40, 52],
      matrix,
      sweepIndices: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      options,
      correctOptionIndex,
    });
  }

  // 7. In-place 1D swap mechanics (tap_sequence!)
  {
    const vials = [22, 48, 65, 31, 84];
    list.push({
      id: 'adv-swap-ends',
      title: 'End-Pipe Swap Cadence',
      conceptTag: 'In-Place Array Swap',
      inputMode: 'tap_sequence',
      prompt: 'Play the two pipes being exchanged by the swap: tap the first endpoint, then the last endpoint!',
      dialogue: 'A temporary variable preserves vials[0] so it can trade places with vials[4]. Tap [0] then [4]!',
      code: `int vials[5] = {${vials.join(', ')}};\nint temp = vials[0];\nvials[0] = vials[4];\nvials[4] = temp;`,
      hint: 'The swap exchanges index 0 and index 4. Tap [0] → [4]!',
      explanation: `vials[0] (${vials[0]}) and vials[4] (${vials[4]}) swap values via temp.`,
      vials,
      targetSequence: [0, 4],
      allowMuteDamper: false,
      sweepIndices: [0, 4],
    });
  }

  // 8. Main diagonal sum of 3x3 sub-matrix
  {
    const matrix = [
      [12, 40, 25, 18],
      [33, 28, 19, 44],
      [50, 16, 30, 22],
    ];
    const diagSum = matrix[0][0] + matrix[1][1] + matrix[2][2];
    const { options, correctOptionIndex } = buildChoiceOptions(`${diagSum}`, [
      `${matrix[0][0] + matrix[0][1] + matrix[0][2]}`,
      `${matrix[0][2] + matrix[1][1] + matrix[2][0]}`,
      `${diagSum + 22}`,
      `${matrix[0][0] + matrix[1][1]}`,
    ]);
    list.push({
      id: 'adv-diagonal-sum',
      title: 'Diagonal Harmonic Spine',
      conceptTag: '2D Diagonal Indexing',
      inputMode: 'multiple_choice',
      prompt: 'What is diagSum after adding grid[i][i] for i = 0..2?',
      dialogue: 'When row and column share the same index i, the sequencer walks the main diagonal!',
      code: `int diagSum = 0;\nfor (int i = 0; i < 3; i++) {\n    diagSum += grid[i][i];\n}\ncout << diagSum;`,
      hint: `Sum grid[0][0] (${matrix[0][0]}) + grid[1][1] (${matrix[1][1]}) + grid[2][2] (${matrix[2][2]}).`,
      explanation: `The main diagonal elements are ${matrix[0][0]}, ${matrix[1][1]}, and ${matrix[2][2]}, totaling ${diagSum}.`,
      vials: [matrix[0][0], matrix[1][1], matrix[2][2], 40, 50],
      matrix,
      sweepIndices: [0, 5, 10],
      options,
      correctOptionIndex,
    });
  }

  return list;
}

export function generateArrayApothecaryRun(tier: GameDifficultyTier): ApothecaryEncounter[] {
  if (tier === 'easy') return generateEasyEncounters();
  if (tier === 'intermediate') return generateIntermediateEncounters();
  return generateAdvancedEncounters();
}
