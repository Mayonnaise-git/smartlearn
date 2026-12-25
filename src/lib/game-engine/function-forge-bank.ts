/**
 * Realm 04: Function Forge — C++ Modular Functions & Scope Question Bank (CP1-CLO4)
 *
 * Run lengths:
 * - Easy (Dusk Forge): 10 randomized weapon & rune forges
 * - Intermediate (Dread Forge): 15 randomized weapon & rune forges
 * - Advanced (Blight & Eden Forge): 20 randomized weapon & rune forges (final forge cleanses an Eden Cursed weapon!)
 */

import type { GameDifficultyTier } from './types';
import {
  FORGE_GLYPH_BY_ID,
  FORGE_WEAPON_TYPES,
  type ForgeElement,
  type ForgeStoneRealm,
  type ForgeVisualTier,
  type ForgeWeaponType,
  type GlyphAsset,
} from './function-forge-assets';

export interface ForgeTierConfig {
  tier: GameDifficultyTier;
  realmLabel: string;
  forgeTitle: string;
  stoneRealm: ForgeStoneRealm;
  weaponTier: ForgeVisualTier;
  questionCount: number;
  accentHex: string;
  glowHex: string;
  grooveHex: string;
  borderClass: string;
  badgeClass: string;
  difficultyGlyphPool: string[];
}

export const FORGE_TIERS: Record<GameDifficultyTier, ForgeTierConfig> = {
  easy: {
    tier: 'easy',
    realmLabel: 'DUSK FORGE · EASY',
    forgeTitle: 'Twilight Runesmith Bench',
    stoneRealm: 'dusk',
    weaponTier: 'dusk',
    questionCount: 10,
    accentHex: '#f59e0b',
    glowHex: '#fde047',
    grooveHex: '#451a03',
    borderClass: 'border-amber-500/80',
    badgeClass: 'border-amber-500/70 bg-amber-950/75 text-amber-200',
    difficultyGlyphPool: ['parens', 'braces', 'semicolon', 'comma', 'assign', 'plus', 'minus', 'mul', 'div', 'stream'],
  },
  intermediate: {
    tier: 'intermediate',
    realmLabel: 'DREAD FORGE · INTERMEDIATE',
    forgeTitle: 'Ember-Tempered Runesmith Bench',
    stoneRealm: 'dread',
    weaponTier: 'dread',
    questionCount: 15,
    accentHex: '#f43f5e',
    glowHex: '#fb7185',
    grooveHex: '#4c0519',
    borderClass: 'border-rose-500/80',
    badgeClass: 'border-rose-500/70 bg-rose-950/75 text-rose-200',
    difficultyGlyphPool: ['ref', 'add_assign', 'sub_assign', 'mul_assign', 'inc', 'dec', 'eq', 'neq', 'lt', 'gt', 'lte', 'gte', 'ternary'],
  },
  advanced: {
    tier: 'advanced',
    realmLabel: 'BLIGHT & EDEN FORGE · ADVANCED',
    forgeTitle: 'Abyssal Cleansing Workbench',
    stoneRealm: 'blight',
    weaponTier: 'blight',
    questionCount: 20,
    accentHex: '#d946ef',
    glowHex: '#f0abfc',
    grooveHex: '#3b0764',
    borderClass: 'border-fuchsia-500/80',
    badgeClass: 'border-fuchsia-500/70 bg-fuchsia-950/75 text-fuchsia-200',
    difficultyGlyphPool: ['scope', 'arrow', 'and', 'or', 'not', 'mod', 'index', 'ref', 'eq', 'neq'],
  },
};

export const WEAPON_DISPLAY_NAMES: Record<ForgeVisualTier, Record<ForgeWeaponType, string>> = {
  dusk: {
    sword: 'Dusk Broadsword',
    bow: 'Dusk Recurve Bow',
    staff: 'Dusk Runecaster Staff',
    dagger: 'Dusk Carving Dagger',
    axe: 'Dusk War Axe',
  },
  dread: {
    sword: 'Dread Emberblade',
    bow: 'Dread Volcanic Warbow',
    staff: 'Dread Storm Staff',
    dagger: 'Dread Fang Dagger',
    axe: 'Dread Magma Axe',
  },
  blight: {
    sword: 'Blight Voidblade',
    bow: 'Blight Rift Bow',
    staff: 'Blight Spire Staff',
    dagger: 'Blight Crystal Kris',
    axe: 'Blight Cleaver Axe',
  },
  eden_cursed: {
    sword: 'Cursed Abyssal Sword',
    bow: 'Cursed Dreadbone Bow',
    staff: 'Cursed Eldritch Staff',
    dagger: 'Cursed Soulfang Dagger',
    axe: 'Cursed Hellmaw Axe',
  },
  eden_cleansed: {
    sword: 'Cleansed Eden Sword',
    bow: 'Cleansed Eden Bow',
    staff: 'Cleansed Eden Staff',
    dagger: 'Cleansed Eden Dagger',
    axe: 'Cleansed Eden Halberd',
  },
};

export interface ForgeQuestionTemplate {
  id: string;
  tier: GameDifficultyTier;
  conceptTag: string;
  cloFocus: string;
  prompt: string;
  codeSnippet: string;
  options: [string, string, string, string];
  correctIndex: number;
  /** C++ symbol glyph IDs authentically tied to this challenge's syntax & difficulty pool */
  candidateGlyphIds: string[];
  hint: string;
  explanation: string;
  smithLine: string;
}

export interface GeneratedForgeOrder {
  orderNumber: number;
  totalOrders: number;
  question: ForgeQuestionTemplate;
  shuffledOptions: string[];
  correctIndex: number;
  weaponType: ForgeWeaponType;
  weaponTier: ForgeVisualTier;
  weaponName: string;
  cleansedWeaponName?: string;
  stoneId: number;
  stoneRealm: ForgeStoneRealm;
  element: ForgeElement;
  isRareBlackRune: boolean;
  glyph: GlyphAsset;
  isEdenCursedFinale: boolean;
}

const EASY_BANK: ForgeQuestionTemplate[] = [
  {
    id: 'ff_e01',
    tier: 'easy',
    conceptTag: 'Function Signature & Return Type',
    cloFocus: 'CP1-CLO4 · Function Declarations',
    prompt: 'Which function header correctly declares a function named addDamage that accepts two integers and returns their integer sum?',
    codeSnippet: `// Fill in the missing header:\n_______________________________ {\n    return base + bonus;\n}`,
    options: [
      'int addDamage(int base, int bonus)',
      'void addDamage(int base, int bonus)',
      'int addDamage(base, bonus)',
      'return addDamage(int base; int bonus)',
    ],
    correctIndex: 0,
    candidateGlyphIds: ['parens', 'comma'],
    hint: 'A function returning an integer starts with `int`, and each parameter in `()` needs its own type separated by `,`.',
    explanation: '`int addDamage(int base, int bonus)` specifies the `int` return type and declares both typed parameters inside `()`.',
    smithLine: 'Start with a solid signature—every blade needs its mold before we pour!',
  },
  {
    id: 'ff_e02',
    tier: 'easy',
    conceptTag: 'Void Functions',
    cloFocus: 'CP1-CLO4 · Void Return Type',
    prompt: 'What return type must replace `___` so this function prints a forge banner without returning a value?',
    codeSnippet: `___ showForgeBanner() {\n    cout << "RUNE READY!" << endl;\n}`,
    options: ['void', 'int', 'null', 'string'],
    correctIndex: 0,
    candidateGlyphIds: ['stream', 'braces'],
    hint: 'In C++, functions that perform an action (like printing with `<<`) and return nothing use `void`.',
    explanation: '`void` tells the compiler this function does not return any value to its caller.',
    smithLine: 'No value returned? Carve a clean `void` rune for pure action!',
  },
  {
    id: 'ff_e03',
    tier: 'easy',
    conceptTag: 'Function Prototype',
    cloFocus: 'CP1-CLO4 · Forward Declarations',
    prompt: 'You want to define `double calcWeight(double iron)` BELOW `main()`. What prototype must you place ABOVE `main()`?',
    codeSnippet: `// Prototype above main():\n_________________________\n\nint main() {\n    cout << calcWeight(4.5);\n}`,
    options: [
      'double calcWeight(double iron);',
      'double calcWeight(double iron) {}',
      'call calcWeight(double iron);',
      'double calcWeight(4.5);',
    ],
    correctIndex: 0,
    candidateGlyphIds: ['semicolon', 'parens'],
    hint: 'A function prototype mirrors the header and ends with a `;` instead of a `{}` body.',
    explanation: 'A forward declaration ends with a semicolon `;`, letting `main()` call the function before its full definition appears.',
    smithLine: 'Declare your blueprint above `main()` and seal it with `;`!',
  },
  {
    id: 'ff_e04',
    tier: 'easy',
    conceptTag: 'Calling Functions',
    cloFocus: 'CP1-CLO4 · Function Invocation',
    prompt: 'Given `int forgePower(int atk, int mult)`, what does `main()` print?',
    codeSnippet: `int forgePower(int atk, int mult) {\n    return atk * mult;\n}\nint main() {\n    int p = forgePower(6, 4);\n    cout << p;\n}`,
    options: ['24', '10', '64', 'Compile error'],
    correctIndex: 0,
    candidateGlyphIds: ['mul', 'assign'],
    hint: 'Substitute `atk = 6` and `mult = 4` into `atk * mult`, then store the returned result in `p`.',
    explanation: '`forgePower(6, 4)` returns `6 * 4 = 24`, which is assigned to `p` and printed.',
    smithLine: 'Trace the arguments straight into the parameters—clean math!',
  },
  {
    id: 'ff_e05',
    tier: 'easy',
    conceptTag: 'Return Statement Execution',
    cloFocus: 'CP1-CLO4 · Return Control Flow',
    prompt: 'What value does `temperBlade(10)` return?',
    codeSnippet: `int temperBlade(int heat) {\n    int boosted = heat + 5;\n    return boosted;\n    boosted = boosted + 100;\n}`,
    options: ['15', '115', '10', '105'],
    correctIndex: 0,
    candidateGlyphIds: ['plus', 'semicolon'],
    hint: 'Once `return` executes, the function exits immediately—any code after it is unreachable.',
    explanation: '`boosted` becomes `10 + 5 = 15`, then `return boosted;` exits immediately before `+ 100` can run.',
    smithLine: 'The moment `return` strikes, the function exits the anvil!',
  },
  {
    id: 'ff_e06',
    tier: 'easy',
    conceptTag: 'Argument Order',
    cloFocus: 'CP1-CLO4 · Positional Parameters',
    prompt: 'What is printed when `subtractDurability(20, 7)` is called?',
    codeSnippet: `int subtractDurability(int total, int wear) {\n    return total - wear;\n}\nint main() {\n    cout << subtractDurability(20, 7);\n}`,
    options: ['13', '-13', '27', '7'],
    correctIndex: 0,
    candidateGlyphIds: ['minus', 'comma'],
    hint: 'Arguments match parameters left-to-right: `total = 20`, `wear = 7`.',
    explanation: 'Positional matching binds `20` to `total` and `7` to `wear`, returning `20 - 7 = 13`.',
    smithLine: 'Order matters on the workbench—first argument binds to first parameter!',
  },
  {
    id: 'ff_e07',
    tier: 'easy',
    conceptTag: 'Function Body Braces',
    cloFocus: 'CP1-CLO4 · Block Structure',
    prompt: 'Which snippet is a syntactically valid C++ function that halves an integer?',
    codeSnippet: `// Choose the valid function definition:`,
    options: [
      'int halfPower(int x) { return x / 2; }',
      'int halfPower(int x); { return x / 2; }',
      'int halfPower[int x] { return x / 2; }',
      'function halfPower(int x) { return x / 2; }',
    ],
    correctIndex: 0,
    candidateGlyphIds: ['div', 'braces'],
    hint: 'Never place a `;` between the `()` parameter list and the `{}` function body.',
    explanation: 'C++ functions use `returnType name(params) { body }` with no semicolon before `{`.',
    smithLine: 'Keep those `{}` braces clean—no stray semicolon before the body!',
  },
  {
    id: 'ff_e08',
    tier: 'easy',
    conceptTag: 'Reusing Functions',
    cloFocus: 'CP1-CLO4 · Modularity & Reuse',
    prompt: 'What does `main()` print when `doubleUp` is called twice?',
    codeSnippet: `int doubleUp(int n) {\n    return n + n;\n}\nint main() {\n    cout << doubleUp(3) + doubleUp(5);\n}`,
    options: ['16', '8', '15', '30'],
    correctIndex: 0,
    candidateGlyphIds: ['plus', 'parens'],
    hint: 'Evaluate each call separately: `doubleUp(3)` is 6, and `doubleUp(5)` is 10.',
    explanation: '`doubleUp(3)` returns `6` and `doubleUp(5)` returns `10`, so `6 + 10 = 16`.',
    smithLine: 'One forged rune can be invoked as many times as you need!',
  },
  {
    id: 'ff_e09',
    tier: 'easy',
    conceptTag: 'Nested Function Calls',
    cloFocus: 'CP1-CLO4 · Composing Calls',
    prompt: 'What is the output of calling `addTwo(triple(4))`?',
    codeSnippet: `int triple(int x) { return x * 3; }\nint addTwo(int y) { return y + 2; }\nint main() {\n    cout << addTwo(triple(4));\n}`,
    options: ['14', '18', '12', '24'],
    correctIndex: 0,
    candidateGlyphIds: ['mul', 'parens'],
    hint: 'Always evaluate the inner call `triple(4)` first, then pass its return value to `addTwo`.',
    explanation: '`triple(4)` returns `12`, then `addTwo(12)` returns `12 + 2 = 14`.',
    smithLine: 'Inner call first, outer call next—stack your runes in sequence!',
  },
  {
    id: 'ff_e10',
    tier: 'easy',
    conceptTag: 'Default Return Value Check',
    cloFocus: 'CP1-CLO4 · Function Expressions',
    prompt: 'What does this code print?',
    codeSnippet: `int forgeFee(int stones) {\n    int rate = 15;\n    return stones * rate;\n}\nint main() {\n    int cost = forgeFee(3);\n    cout << cost - 5;\n}`,
    options: ['40', '45', '30', '10'],
    correctIndex: 0,
    candidateGlyphIds: ['assign', 'minus'],
    hint: '`forgeFee(3)` computes `3 * 15 = 45`, then `main()` prints `cost - 5`.',
    explanation: '`cost` receives `45` from `forgeFee(3)`, and `45 - 5` outputs `40`.',
    smithLine: 'A clean final Dusk etch—lock that rune into the weapon!',
  },
];

const INTERMEDIATE_BANK: ForgeQuestionTemplate[] = [
  {
    id: 'ff_i01',
    tier: 'intermediate',
    conceptTag: 'Pass-by-Value vs Reference',
    cloFocus: 'CP1-CLO4 · Pass-by-Reference (&)',
    prompt: 'What does `main()` print when `hp` is passed by VALUE (no `&`)?',
    codeSnippet: `void heal(int hp) {\n    hp += 20;\n}\nint main() {\n    int hp = 50;\n    heal(hp);\n    cout << hp;\n}`,
    options: ['50', '70', '20', 'Compile error'],
    correctIndex: 0,
    candidateGlyphIds: ['add_assign', 'ref'],
    hint: 'Without `&`, `heal` modifies only its own local copy of `hp`.',
    explanation: 'Pass-by-value copies `50` into `heal`. The original `hp` in `main()` stays `50`.',
    smithLine: 'Careful! Without `&`, your strike only hits a copy of the steel!',
  },
  {
    id: 'ff_i02',
    tier: 'intermediate',
    conceptTag: 'Pass-by-Reference Mutation',
    cloFocus: 'CP1-CLO4 · Pass-by-Reference (&)',
    prompt: 'Now `hp` is passed by REFERENCE (`int &hp`). What does `main()` print?',
    codeSnippet: `void heal(int &hp) {\n    hp += 25;\n}\nint main() {\n    int hp = 50;\n    heal(hp);\n    cout << hp;\n}`,
    options: ['75', '50', '25', '0'],
    correctIndex: 0,
    candidateGlyphIds: ['ref', 'add_assign'],
    hint: '`int &hp` binds directly to `main()`\'s `hp` variable.',
    explanation: 'Because `hp` is a reference (`&`), `hp += 25` updates the caller\'s variable from `50` to `75`.',
    smithLine: 'Carve the `&` tether rune to bind straight to the caller\'s variable!',
  },
  {
    id: 'ff_i03',
    tier: 'intermediate',
    conceptTag: 'Swap with References',
    cloFocus: 'CP1-CLO4 · Reference Parameters',
    prompt: 'What parameter list makes `swapRunes` actually swap the two caller variables?',
    codeSnippet: `void swapRunes(________________) {\n    int temp = a;\n    a = b;\n    b = temp;\n}`,
    options: [
      'int &a, int &b',
      'int a, int b',
      'int &a, int b',
      'ref int a, ref int b',
    ],
    correctIndex: 0,
    candidateGlyphIds: ['ref'],
    hint: 'Both `a` and `b` must be passed by reference using `&` so both caller variables change.',
    explanation: '`int &a, int &b` allows the function to mutate both original variables in the caller.',
    smithLine: 'Both parameters need `&` or half the swap vanishes into thin air!',
  },
  {
    id: 'ff_i04',
    tier: 'intermediate',
    conceptTag: 'Compound Subtraction',
    cloFocus: 'CP1-CLO4 · Reference Mutation',
    prompt: 'What is printed after `drainShield` is called twice?',
    codeSnippet: `void drainShield(int &shield) {\n    shield -= 15;\n}\nint main() {\n    int s = 100;\n    drainShield(s);\n    drainShield(s);\n    cout << s;\n}`,
    options: ['70', '85', '100', '30'],
    correctIndex: 0,
    candidateGlyphIds: ['sub_assign', 'ref'],
    hint: 'Each call subtracts `15` from the real `s` variable.',
    explanation: 'First call: `100 -> 85`. Second call: `85 -> 70`.',
    smithLine: 'Two Dread strikes on the same reference—track the live state!',
  },
  {
    id: 'ff_i05',
    tier: 'intermediate',
    conceptTag: 'Multiplier Buff',
    cloFocus: 'CP1-CLO4 · Reference Mutation',
    prompt: 'What does `main()` output?',
    codeSnippet: `void empower(int &dmg, int factor) {\n    dmg *= factor;\n}\nint main() {\n    int d = 8;\n    empower(d, 3);\n    cout << d;\n}`,
    options: ['24', '8', '11', '3'],
    correctIndex: 0,
    candidateGlyphIds: ['mul_assign', 'ref'],
    hint: '`dmg` is a reference (`&`), while `factor` is passed by value (`3`).',
    explanation: '`d` is mutated in-place by `dmg *= 3`, producing `24`.',
    smithLine: 'Multiply the blade\'s core directly with `*=`!',
  },
  {
    id: 'ff_i06',
    tier: 'intermediate',
    conceptTag: 'Increment Helper',
    cloFocus: 'CP1-CLO4 · Reference Counters',
    prompt: 'What does `main()` print after three `addHit` calls?',
    codeSnippet: `void addHit(int &hits) {\n    hits++;\n}\nint main() {\n    int combo = 2;\n    addHit(combo);\n    addHit(combo);\n    addHit(combo);\n    cout << combo;\n}`,
    options: ['5', '2', '3', '6'],
    correctIndex: 0,
    candidateGlyphIds: ['inc', 'ref'],
    hint: '`combo` starts at `2` and increments by `1` on each of the 3 calls.',
    explanation: 'Three `hits++` increments on the reference raise `combo` from `2` to `5`.',
    smithLine: 'Stack those `++` strikes on the same reference counter!',
  },
  {
    id: 'ff_i07',
    tier: 'intermediate',
    conceptTag: 'Decrement Guard',
    cloFocus: 'CP1-CLO4 · Reference Mutation',
    prompt: 'What is printed when `useCharge` runs?',
    codeSnippet: `void useCharge(int &charges) {\n    if (charges > 0) charges--;\n}\nint main() {\n    int c = 1;\n    useCharge(c);\n    useCharge(c);\n    cout << c;\n}`,
    options: ['0', '-1', '1', '2'],
    correctIndex: 0,
    candidateGlyphIds: ['dec', 'gt'],
    hint: 'On the second call, `charges` is already `0`, so `charges > 0` is false.',
    explanation: 'First call drops `c` from `1` to `0`. Second call skips `charges--` because `0 > 0` is false.',
    smithLine: 'Guard your `--` decrements so charges never underflow!',
  },
  {
    id: 'ff_i08',
    tier: 'intermediate',
    conceptTag: 'Default Parameters',
    cloFocus: 'CP1-CLO4 · Default Arguments',
    prompt: 'What does `main()` output with this default parameter?',
    codeSnippet: `int forgeStrike(int base, int bonus = 5) {\n    return base + bonus;\n}\nint main() {\n    cout << forgeStrike(10) << "-" << forgeStrike(10, 2);\n}`,
    options: ['15-12', '10-12', '15-15', 'Compile error'],
    correctIndex: 0,
    candidateGlyphIds: ['eq', 'lte'],
    hint: 'Omitting the second argument uses `bonus = 5`; passing `2` overrides the default.',
    explanation: '`forgeStrike(10)` uses default `5` (`15`), while `forgeStrike(10, 2)` overrides it (`12`).',
    smithLine: 'Default arguments supply backup power when the caller omits them!',
  },
  {
    id: 'ff_i09',
    tier: 'intermediate',
    conceptTag: 'Default Parameter Order Rule',
    cloFocus: 'CP1-CLO4 · Default Arguments',
    prompt: 'Which function signature is VALID in C++ for default parameters?',
    codeSnippet: `// All default parameters must appear at the trailing (right) end:`,
    options: [
      'int craft(int a, int b = 2, int c = 3)',
      'int craft(int a = 1, int b, int c = 3)',
      'int craft(int a = 1, int b, int c)',
      'int craft(int a, int b = 2, int c)',
    ],
    correctIndex: 0,
    candidateGlyphIds: ['gte', 'neq'],
    hint: 'In C++, once a parameter has a default value, EVERY parameter to its right must also have one.',
    explanation: 'Trailing defaults (`int a, int b = 2, int c = 3`) are valid; placing a non-default after a default is a compile error.',
    smithLine: 'Default parameters always stack cleanly on the right!',
  },
  {
    id: 'ff_i10',
    tier: 'intermediate',
    conceptTag: 'Function Overloading',
    cloFocus: 'CP1-CLO4 · Overloaded Signatures',
    prompt: 'Which overloaded `scale` function is called by `scale(2.5)`?',
    codeSnippet: `int scale(int x) { return x * 2; }\ndouble scale(double x) { return x * 3.0; }\nint main() {\n    cout << scale(2.5);\n}`,
    options: ['7.5', '5', '6', 'Ambiguous compile error'],
    correctIndex: 0,
    candidateGlyphIds: ['eq', 'lt'],
    hint: '`2.5` is a `double` literal, so C++ selects the `double` overload.',
    explanation: 'Function overloading matches the argument type: `scale(2.5)` invokes `scale(double)` and returns `7.5`.',
    smithLine: 'Same rune name, different parameter type—C++ picks the exact match!',
  },
  {
    id: 'ff_i11',
    tier: 'intermediate',
    conceptTag: 'Overloading Rule Trap',
    cloFocus: 'CP1-CLO4 · Overloaded Signatures',
    prompt: 'Why does this pair of functions fail to compile?',
    codeSnippet: `int runePower(int x) { return x * 2; }\ndouble runePower(int x) { return x * 2.5; }`,
    options: [
      'Overloads cannot differ ONLY by return type',
      'Functions cannot return double',
      'Parameter name x cannot be reused',
      'Missing semicolon after braces',
    ],
    correctIndex: 0,
    candidateGlyphIds: ['neq'],
    hint: 'Both functions have the exact same name AND identical `(int)` parameter list.',
    explanation: 'In C++, overloaded functions must differ in their parameter list (count or types), not solely in return type.',
    smithLine: 'Return type alone cannot distinguish two overloaded runes!',
  },
  {
    id: 'ff_i12',
    tier: 'intermediate',
    conceptTag: 'Boolean Comparison Helper',
    cloFocus: 'CP1-CLO4 · Predicate Functions',
    prompt: 'What does `isCritical(95, 90)` return?',
    codeSnippet: `bool isCritical(int roll, int threshold) {\n    return roll >= threshold;\n}`,
    options: ['true', 'false', '95', '5'],
    correctIndex: 0,
    candidateGlyphIds: ['gte'],
    hint: 'Evaluate `95 >= 90` as a boolean expression.',
    explanation: '`95 >= 90` is `true`, which the `bool` function returns directly.',
    smithLine: 'Predicate helpers return crisp `true` or `false` directly!',
  },
  {
    id: 'ff_i13',
    tier: 'intermediate',
    conceptTag: 'Ternary Inline Return',
    cloFocus: 'CP1-CLO4 · Conditional Returns',
    prompt: 'What does `maxForge(14, 19)` return?',
    codeSnippet: `int maxForge(int a, int b) {\n    return (a > b) ? a : b;\n}`,
    options: ['19', '14', '1', '0'],
    correctIndex: 0,
    candidateGlyphIds: ['ternary', 'gt'],
    hint: '`14 > 19` is false, so the `?:` operator selects the value after `:`.',
    explanation: 'Because `a > b` is false, the ternary expression evaluates to `b`, returning `19`.',
    smithLine: 'The `?:` rune makes a razor-sharp one-line return!',
  },
  {
    id: 'ff_i14',
    tier: 'intermediate',
    conceptTag: 'Equality Guard Function',
    cloFocus: 'CP1-CLO4 · Predicate Functions',
    prompt: 'What does `main()` print?',
    codeSnippet: `bool isMaxLevel(int lvl) {\n    return lvl == 10;\n}\nint main() {\n    cout << (isMaxLevel(10) ? "MAX" : "FORGE");\n}`,
    options: ['MAX', 'FORGE', '10', 'true'],
    correctIndex: 0,
    candidateGlyphIds: ['eq', 'ternary'],
    hint: '`isMaxLevel(10)` returns `true`, triggering the first ternary branch.',
    explanation: '`10 == 10` is `true`, so the ternary prints `"MAX"`.',
    smithLine: 'Test equality cleanly with `==`, never single `=`!',
  },
  {
    id: 'ff_i15',
    tier: 'intermediate',
    conceptTag: 'Upper-Bound Clamp Helper',
    cloFocus: 'CP1-CLO4 · Guard Helpers',
    prompt: 'What does `capHeat(140)` return?',
    codeSnippet: `int capHeat(int heat) {\n    if (heat <= 100) return heat;\n    return 100;\n}`,
    options: ['100', '140', '40', '0'],
    correctIndex: 0,
    candidateGlyphIds: ['lte'],
    hint: '`140 <= 100` is false, so execution falls through to `return 100;`.',
    explanation: 'Because `140` exceeds `100`, the guard skips the first return and caps the result at `100`.',
    smithLine: 'Dread Forge tempered! Lock that final `<=` clamp rune in!',
  },
];

const ADVANCED_BANK: ForgeQuestionTemplate[] = [
  {
    id: 'ff_a01',
    tier: 'advanced',
    conceptTag: 'Global Scope Resolution (::)',
    cloFocus: 'CP1-CLO4 · Scope & Shadowing',
    prompt: 'A local variable shadows global `x`. What does `showScope()` print?',
    codeSnippet: `int x = 50;\nvoid showScope() {\n    int x = 10;\n    cout << x << "," << ::x;\n}`,
    options: ['10,50', '50,10', '10,10', '50,50'],
    correctIndex: 0,
    candidateGlyphIds: ['scope'],
    hint: '`x` reads the local variable (`10`), while `::x` explicitly reaches the global `x` (`50`).',
    explanation: 'The scope resolution operator `::` bypasses local shadowing to access global `x = 50`.',
    smithLine: 'Piercing variable shadows takes the `::` scope rune!',
  },
  {
    id: 'ff_a02',
    tier: 'advanced',
    conceptTag: 'Trailing Return Type (->)',
    cloFocus: 'CP1-CLO4 · Modern C++ Signatures',
    prompt: 'What does this modern C++ trailing-return function return for `forgeRatio(9, 2)`?',
    codeSnippet: `auto forgeRatio(double a, double b) -> double {\n    return a / b;\n}`,
    options: ['4.5', '4', '18', 'Compile error'],
    correctIndex: 0,
    candidateGlyphIds: ['arrow'],
    hint: '`auto name(params) -> double` declares a `double` return type using `->`.',
    explanation: 'Both parameters are `double`, so `9.0 / 2.0` returns `4.5`.',
    smithLine: 'Modern runesmiths carve `->` for crystal-clear trailing returns!',
  },
  {
    id: 'ff_a03',
    tier: 'advanced',
    conceptTag: 'Static Local Persistence',
    cloFocus: 'CP1-CLO4 · Storage Duration & Scope',
    prompt: 'What does `main()` print when `count` is declared `static` inside the function?',
    codeSnippet: `int nextRuneId() {\n    static int count = 0;\n    count = count + 1;\n    return count;\n}\nint main() {\n    cout << nextRuneId() << nextRuneId() << nextRuneId();\n}`,
    options: ['123', '111', '012', '333'],
    correctIndex: 0,
    candidateGlyphIds: ['eq'],
    hint: 'A `static` local variable initializes only ONCE and keeps its value between calls.',
    explanation: 'Each call increments the persisted `static` counter: `1`, then `2`, then `3`, printing `123`.',
    smithLine: '`static` locals survive across calls while staying hidden inside scope!',
  },
  {
    id: 'ff_a04',
    tier: 'advanced',
    conceptTag: 'Array Parameter Indexing ([])',
    cloFocus: 'CP1-CLO4 · Passing Arrays to Functions',
    prompt: 'What does `firstPlusLast(gems, 4)` return?',
    codeSnippet: `int firstPlusLast(int arr[], int n) {\n    return arr[0] + arr[n - 1];\n}\nint main() {\n    int gems[4] = {5, 10, 20, 15};\n    cout << firstPlusLast(gems, 4);\n}`,
    options: ['20', '15', '50', '35'],
    correctIndex: 0,
    candidateGlyphIds: ['index'],
    hint: '`arr[0]` is `5` and `arr[3]` (`n - 1`) is `15`.',
    explanation: 'Array parameters let functions read elements by index `[]`: `5 + 15 = 20`.',
    smithLine: 'Pass the array with `[]` and always pass its length alongside it!',
  },
  {
    id: 'ff_a05',
    tier: 'advanced',
    conceptTag: 'Logical AND Guard (&&)',
    cloFocus: 'CP1-CLO4 · Short-Circuit Guards',
    prompt: 'What does `canEnchant(12, true)` return?',
    codeSnippet: `bool canEnchant(int mana, bool hasStone) {\n    return (mana >= 10) && hasStone;\n}`,
    options: ['true', 'false', '12', 'Compile error'],
    correctIndex: 0,
    candidateGlyphIds: ['and'],
    hint: 'Both `(12 >= 10)` and `hasStone` (`true`) must be true for `&&`.',
    explanation: 'Since both conditions are true, `&&` evaluates to `true`.',
    smithLine: 'Both wards must hold true to ignite the `&&` seal!',
  },
  {
    id: 'ff_a06',
    tier: 'advanced',
    conceptTag: 'Logical OR Fallback (||)',
    cloFocus: 'CP1-CLO4 · Short-Circuit Guards',
    prompt: 'What does `isEmergency(0, true)` return?',
    codeSnippet: `bool isEmergency(int shields, bool cursed) {\n    return (shields == 0) || cursed;\n}`,
    options: ['true', 'false', '0', 'Compile error'],
    correctIndex: 0,
    candidateGlyphIds: ['or', 'eq'],
    hint: 'With `||`, if EITHER side is true, the whole expression returns `true`.',
    explanation: 'Both `shields == 0` and `cursed` are true, so `||` returns `true` immediately.',
    smithLine: 'Either trigger fires the `||` alarm ward!',
  },
  {
    id: 'ff_a07',
    tier: 'advanced',
    conceptTag: 'Logical NOT Negation (!)',
    cloFocus: 'CP1-CLO4 · Boolean Negation',
    prompt: 'What does `needsRepair(false)` return?',
    codeSnippet: `bool needsRepair(bool intact) {\n    return !intact;\n}`,
    options: ['true', 'false', '0', 'Compile error'],
    correctIndex: 0,
    candidateGlyphIds: ['not'],
    hint: '`!` flips `false` to `true` and `true` to `false`.',
    explanation: 'Negating `false` with `!` produces `true`.',
    smithLine: 'One crisp `!` rune inverts the entire boolean ward!',
  },
  {
    id: 'ff_a08',
    tier: 'advanced',
    conceptTag: 'Modulo Cyclic Helper (%)',
    cloFocus: 'CP1-CLO4 · Modular Arithmetic Helpers',
    prompt: 'What does `nextSlot(4, 5)` return for a 5-slot rune wheel?',
    codeSnippet: `int nextSlot(int cur, int total) {\n    return (cur + 1) % total;\n}`,
    options: ['0', '5', '1', '4'],
    correctIndex: 0,
    candidateGlyphIds: ['mod'],
    hint: 'Compute `(4 + 1) % 5 = 5 % 5`.',
    explanation: '`5 % 5` has remainder `0`, wrapping smoothly back to slot `0`.',
    smithLine: 'The `%` modulo rune wraps your forge wheel seamlessly!',
  },
  {
    id: 'ff_a09',
    tier: 'advanced',
    conceptTag: 'Recursion Base Case',
    cloFocus: 'CP1-CLO4 · Recursive Call Stack',
    prompt: 'What does `sumDown(4)` return?',
    codeSnippet: `int sumDown(int n) {\n    if (n <= 0) return 0;\n    return n + sumDown(n - 1);\n}`,
    options: ['10', '4', '24', 'Infinite recursion'],
    correctIndex: 0,
    candidateGlyphIds: ['eq'],
    hint: 'Unwind the call stack: `4 + 3 + 2 + 1 + 0`.',
    explanation: 'Recursion adds `4 + 3 + 2 + 1 + 0 = 10` and stops cleanly at `n <= 0`.',
    smithLine: 'Every recursive rune needs a rock-solid base case!',
  },
  {
    id: 'ff_a10',
    tier: 'advanced',
    conceptTag: 'Recursive Factorial',
    cloFocus: 'CP1-CLO4 · Recursive Call Stack',
    prompt: 'What does `fact(4)` return?',
    codeSnippet: `int fact(int n) {\n    if (n <= 1) return 1;\n    return n * fact(n - 1);\n}`,
    options: ['24', '10', '12', '4'],
    correctIndex: 0,
    candidateGlyphIds: ['neq'],
    hint: 'Multiply down to the base case: `4 * 3 * 2 * 1`.',
    explanation: '`fact(4)` computes `4 * 3 * 2 * 1 = 24`.',
    smithLine: 'Unwind each frame on the call stack without dropping a factor!',
  },
  {
    id: 'ff_a11',
    tier: 'advanced',
    conceptTag: 'Const Reference Parameter',
    cloFocus: 'CP1-CLO4 · Safe Reference Passing',
    prompt: 'Why use `const string &name` as a function parameter instead of `string name`?',
    codeSnippet: `void inspect(const string &name) {\n    cout << name;\n}`,
    options: [
      'Avoids copying the string while preventing accidental edits',
      'Allows the function to erase the caller string',
      'Converts the string into an integer',
      'Makes the function run recursively',
    ],
    correctIndex: 0,
    candidateGlyphIds: ['ref'],
    hint: '`&` avoids copying, and `const` locks the parameter as read-only.',
    explanation: '`const T&` gives zero-copy performance while guaranteeing the caller\'s data cannot be modified.',
    smithLine: 'Seal your `&` reference with `const` for speed AND safety!',
  },
  {
    id: 'ff_a12',
    tier: 'advanced',
    conceptTag: 'Array Mutation Inside Function',
    cloFocus: 'CP1-CLO4 · Array Decay & Mutation',
    prompt: 'Arrays decay to pointers when passed to functions. What does `main()` print?',
    codeSnippet: `void boostFirst(int arr[]) {\n    arr[0] = 99;\n}\nint main() {\n    int runes[3] = {1, 2, 3};\n    boostFirst(runes);\n    cout << runes[0];\n}`,
    options: ['99', '1', '0', 'Compile error'],
    correctIndex: 0,
    candidateGlyphIds: ['index'],
    hint: 'Modifying `arr[0]` inside the function modifies the original `runes` array directly.',
    explanation: 'Because C++ passes arrays by pointer to their first element, `arr[0] = 99` updates `runes[0]` to `99`.',
    smithLine: 'Array parameters point straight to the real rack of runes!',
  },
  {
    id: 'ff_a13',
    tier: 'advanced',
    conceptTag: 'Block Scope Shadowing',
    cloFocus: 'CP1-CLO4 · Inner Block Lifetime',
    prompt: 'What does `testBlock()` print?',
    codeSnippet: `void testBlock() {\n    int x = 7;\n    {\n        int x = 42;\n    }\n    cout << x;\n}`,
    options: ['7', '42', '49', 'Compile error'],
    correctIndex: 0,
    candidateGlyphIds: ['scope'],
    hint: 'The inner `int x = 42` is destroyed as soon as its `{}` block closes.',
    explanation: 'The inner `x` only exists inside its nested `{}` block; outer `x` remains `7`.',
    smithLine: 'Inner block variables vanish the instant their `{}` chamber closes!',
  },
  {
    id: 'ff_a14',
    tier: 'advanced',
    conceptTag: 'Short-Circuit Division Guard',
    cloFocus: 'CP1-CLO4 · Safe Guard Clauses',
    prompt: 'Why is `safeDiv(10, 0)` safe from dividing by zero?',
    codeSnippet: `bool safeDiv(int a, int b) {\n    return (b != 0) && (a / b > 2);\n}`,
    options: [
      '`&&` short-circuits when `b != 0` is false, skipping `a / b`',
      'C++ automatically returns 0 for `a / 0`',
      '`!=` converts `b` to 1',
      'The function never executes `a / b`',
    ],
    correctIndex: 0,
    candidateGlyphIds: ['and', 'neq'],
    hint: 'When the left side of `&&` is false, C++ never evaluates the right side.',
    explanation: 'Short-circuit evaluation stops at `b != 0` when `b == 0`, preventing division by zero.',
    smithLine: 'Short-circuit `&&` guards keep the forge from exploding!',
  },
  {
    id: 'ff_a15',
    tier: 'advanced',
    conceptTag: 'Pointer Member Arrow (->)',
    cloFocus: 'CP1-CLO4 · Struct Pointer Parameters',
    prompt: 'Inside a function taking a pointer `Rune *r`, how do you read its `power` field?',
    codeSnippet: `struct Rune { int power; };\nint readPower(Rune *r) {\n    return ________;\n}`,
    options: ['r->power', 'r.power', 'r::power', '&r.power'],
    correctIndex: 0,
    candidateGlyphIds: ['arrow'],
    hint: 'Use `.` for direct structs and `->` for pointers to structs.',
    explanation: 'The arrow operator `r->power` dereferences the pointer `r` and accesses `power`.',
    smithLine: 'Use the `->` arrow rune to reach through a pointer!',
  },
  {
    id: 'ff_a16',
    tier: 'advanced',
    conceptTag: 'Even-Index Modulo Filter',
    cloFocus: 'CP1-CLO4 · Helper Composition',
    prompt: 'What does `isEvenRune(8)` return?',
    codeSnippet: `bool isEvenRune(int id) {\n    return (id % 2) == 0;\n}`,
    options: ['true', 'false', '0', '4'],
    correctIndex: 0,
    candidateGlyphIds: ['mod', 'eq'],
    hint: '`8 % 2` equals `0`, and `0 == 0` is `true`.',
    explanation: 'Even numbers leave remainder `0` under `% 2`, returning `true`.',
    smithLine: 'Pair `%` with `==` to sort even and odd runes!',
  },
  {
    id: 'ff_a17',
    tier: 'advanced',
    conceptTag: 'Reference Return & Mutation',
    cloFocus: 'CP1-CLO4 · Chained Reference Calls',
    prompt: 'What does `main()` print?',
    codeSnippet: `void doubleRef(int &n) { n = n * 2; }\nvoid addOneRef(int &n) { n = n + 1; }\nint main() {\n    int v = 5;\n    doubleRef(v);\n    addOneRef(v);\n    cout << v;\n}`,
    options: ['11', '12', '5', '6'],
    correctIndex: 0,
    candidateGlyphIds: ['ref'],
    hint: 'Trace sequentially: `5 -> 10 -> 11`.',
    explanation: '`doubleRef(v)` makes `v = 10`, then `addOneRef(v)` makes `v = 11`.',
    smithLine: 'Two `&` runes in sequence—each transforms the live value!',
  },
  {
    id: 'ff_a18',
    tier: 'advanced',
    conceptTag: 'Guard Clause with OR & NOT',
    cloFocus: 'CP1-CLO4 · Edge Guards',
    prompt: 'When does `rejectRune(int lvl, bool cracked)` return `true`?',
    codeSnippet: `bool rejectRune(int lvl, bool cracked) {\n    return (lvl < 1) || cracked;\n}`,
    options: [
      'When `lvl` is 0 or negative, OR when `cracked` is true',
      'Only when BOTH `lvl < 1` and `cracked` are true',
      'Only when `cracked` is false',
      'Never',
    ],
    correctIndex: 0,
    candidateGlyphIds: ['or'],
    hint: '`||` returns `true` if either condition is satisfied.',
    explanation: 'Either an invalid level (`lvl < 1`) or a cracked stone (`cracked == true`) triggers rejection.',
    smithLine: 'Catch every bad edge case before socketing!',
  },
  {
    id: 'ff_a19',
    tier: 'advanced',
    conceptTag: 'Not-Equal Sentinel Check',
    cloFocus: 'CP1-CLO4 · Array Traversal Helper',
    prompt: 'What does `countNonZero(a, 4)` return?',
    codeSnippet: `int countNonZero(int a[], int n) {\n    int c = 0;\n    for (int i = 0; i < n; i++)\n        if (a[i] != 0) c++;\n    return c;\n}\n// a = {3, 0, 7, 0}`,
    options: ['2', '4', '10', '0'],
    correctIndex: 0,
    candidateGlyphIds: ['index', 'neq'],
    hint: 'Only `a[0] = 3` and `a[2] = 7` satisfy `a[i] != 0`.',
    explanation: 'Two elements are non-zero, so `countNonZero` returns `2`.',
    smithLine: 'One more Blight rune—then the Cursed Abyssal Weapon awaits!',
  },
  {
    id: 'ff_a20',
    tier: 'advanced',
    conceptTag: 'Eden Purification · Scope, Ref & Guard Mastery',
    cloFocus: 'CP1-CLO4 · Capstone Function Synthesis',
    prompt: 'EDEN FINALE: What does `main()` print after `purifyWeapon` cleanses the cursed power?',
    codeSnippet: `int seal = 10;\nvoid purifyWeapon(int &curse, bool ready) {\n    int seal = 3;\n    if (ready && curse != 0) {\n        curse = (curse % ::seal) + seal;\n    }\n}\nint main() {\n    int c = 24;\n    purifyWeapon(c, true);\n    cout << c;\n}`,
    options: ['7', '3', '14', '24'],
    correctIndex: 0,
    candidateGlyphIds: ['scope', 'and', 'mod', 'ref'],
    hint: '`::seal` is global `10`, local `seal` is `3`. Compute `(24 % 10) + 3` and assign to reference `curse`.',
    explanation: '`24 % 10 = 4`, plus local `seal (3)` = `7`. Because `curse` is a reference (`&`), `c` becomes `7` and the curse shatters!',
    smithLine: 'THIS IS IT! Carve the Eden purification rune and SHATTER THE CHAINS!',
  },
];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates a full randomized Function Forge run:
 * - 10 (Easy / Dusk), 15 (Intermediate / Dread), or 20 (Advanced / Blight + Eden Cursed finale)
 * - Random weapons (no back-to-back repeats)
 * - Random blank rune stones from all 30 stone shapes (no repeats within a run)
 * - Random C++ symbol glyphs authentic to each question & difficulty pool (no back-to-back repeats)
 * - Shuffled MCQ choices
 */
export function generateFunctionForgeRun(tier: GameDifficultyTier): GeneratedForgeOrder[] {
  const cfg = FORGE_TIERS[tier];
  const rawBank =
    tier === 'easy'
      ? EASY_BANK
      : tier === 'intermediate'
        ? INTERMEDIATE_BANK
        : ADVANCED_BANK;

  // For Advanced, keep ff_a20 as the climactic Eden Cursed Finale while shuffling all earlier questions!
  let orderedQuestions: ForgeQuestionTemplate[];
  if (tier === 'advanced') {
    const finale = rawBank.find((q) => q.id === 'ff_a20') || rawBank[rawBank.length - 1];
    const others = shuffleArray(rawBank.filter((q) => q.id !== finale.id)).slice(0, cfg.questionCount - 1);
    orderedQuestions = [...others, finale];
  } else {
    orderedQuestions = shuffleArray(rawBank).slice(0, cfg.questionCount);
  }

  // Shuffle all 30 stone IDs so every order gets a unique random stone shape
  const stonePool = shuffleArray(Array.from({ length: 30 }, (_, i) => i + 1));
  const standardElements: ForgeElement[] = ['ice', 'fire', 'nature', 'wind'];

  let prevWeapon: ForgeWeaponType | null = null;
  let prevGlyphId: string | null = null;
  let prevElement: ForgeElement | null = null;
  let blackCount = 0;

  return orderedQuestions.map((q, idx) => {
    const isEdenCursedFinale = tier === 'advanced' && idx === orderedQuestions.length - 1;

    // Pick random weapon avoiding back-to-back duplicate
    const weaponChoices = FORGE_WEAPON_TYPES.filter((w) => w !== prevWeapon);
    const weaponType = weaponChoices[Math.floor(Math.random() * weaponChoices.length)];
    prevWeapon = weaponType;

    // Random rune stone colors (+ ~9% Rare Black Crow delivery!) apply ONLY on Easy difficulty;
    // Intermediate & Advanced use their designated Dread / Blight / Eden tier rune stone colors!
    let element: ForgeElement;
    let isRareBlackRune = false;
    if (tier === 'easy') {
      if (prevElement !== 'black' && blackCount < 2 && Math.random() < 0.09) {
        element = 'black';
        blackCount += 1;
        isRareBlackRune = true;
      } else {
        const elemChoices = standardElements.filter((e) => e !== prevElement);
        element = elemChoices[Math.floor(Math.random() * elemChoices.length)];
      }
      prevElement = element;
    } else {
      element = tier === 'intermediate' ? 'fire' : isEdenCursedFinale ? 'nature' : 'ice';
    }

    // Pick random glyph from this question's authentic candidate glyphs (filtered to difficulty pool)
    const validCandidates = q.candidateGlyphIds.filter(
      (gid) => cfg.difficultyGlyphPool.includes(gid) && FORGE_GLYPH_BY_ID[gid]
    );
    const pool = validCandidates.length > 0 ? validCandidates : cfg.difficultyGlyphPool;
    const nonRepeatPool = pool.filter((gid) => gid !== prevGlyphId);
    const chosenPool = nonRepeatPool.length > 0 ? nonRepeatPool : pool;
    const chosenGlyphId = chosenPool[Math.floor(Math.random() * chosenPool.length)];
    prevGlyphId = chosenGlyphId;
    const glyph = FORGE_GLYPH_BY_ID[chosenGlyphId] || FORGE_GLYPH_BY_ID['parens'];

    // Shuffle options cleanly and track new correct index
    const indexedOpts = q.options.map((text, i) => ({ text, isRight: i === q.correctIndex }));
    const shuffled = shuffleArray(indexedOpts);
    const newCorrectIndex = shuffled.findIndex((o) => o.isRight);

    const weaponTier: ForgeVisualTier = isEdenCursedFinale ? 'eden_cursed' : cfg.weaponTier;
    const stoneRealm: ForgeStoneRealm = isEdenCursedFinale ? 'eden' : cfg.stoneRealm;

    return {
      orderNumber: idx + 1,
      totalOrders: orderedQuestions.length,
      question: q,
      shuffledOptions: shuffled.map((o) => o.text),
      correctIndex: newCorrectIndex,
      weaponType,
      weaponTier,
      weaponName: WEAPON_DISPLAY_NAMES[weaponTier][weaponType],
      cleansedWeaponName: isEdenCursedFinale
        ? WEAPON_DISPLAY_NAMES.eden_cleansed[weaponType]
        : undefined,
      stoneId: stonePool[idx % stonePool.length],
      stoneRealm,
      element,
      isRareBlackRune,
      glyph,
      isEdenCursedFinale,
    };
  });
}
