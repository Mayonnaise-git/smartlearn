/**
 * Syntax Valley (CP1-CLO1: Variables, Types & Expressions)
 * 24 unique C++ questions supporting BOTH Multiple-Choice AND Live C++ Coding challenges.
 * Randomized per run so every student receives a unique encounter sequence and option order.
 * Encounter counts: Easy = 10, Intermediate = 15, Advanced = 20.
 */

import type { GameDifficultyTier } from './types';

export type SyntaxEncounterKind = 'monster' | 'npc';
export type SyntaxChallengeMode = 'multiple_choice' | 'coding';

export interface SyntaxValleyQuestion {
  id: string;
  cloCode: 'CP1-CLO1';
  concept: string;
  prompt: string;
  npcDialogue: string;
  monsterFlavor: string;
  code: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  explanation: string;
  codingChallenge: {
    instruction: string;
    starterCode: string;
    /** Every group in requiredTokenGroups must have at least one matching regex/token in the student's code */
    requiredPatterns: RegExp[];
    forbiddenPatterns?: RegExp[];
    sampleSolution: string;
  };
}

export interface GeneratedSyntaxEncounter {
  encounterNumber: number;
  question: SyntaxValleyQuestion;
  kind: SyntaxEncounterKind;
  mode: SyntaxChallengeMode;
  isBoss?: boolean;
  npcName?: string;
  npcRole?: string;
  shuffledOptions: Array<{
    id: string;
    label: string;
    isCorrect: boolean;
  }>;
}

export const SYNTAX_VALLEY_NPCS = [
  { name: 'Elder Marco', role: 'Valley Archivist' },
  { name: 'Mira', role: 'Settlement Blacksmith' },
  { name: 'Toby', role: 'Merchant Apprentice' },
  { name: 'Sera', role: 'Bridge Quartermaster' },
  { name: 'Dante', role: 'Lantern Keeper' },
];

export const SYNTAX_VALLEY_MONSTERS: Record<
  GameDifficultyTier,
  {
    name: string;
    bossName: string;
    title: string;
    encounterCount: number;
    defaultTimerSeconds: number;
    codingProbability: number;
  }
> = {
  easy: {
    name: 'Forest Slime',
    bossName: 'Elder Slime King',
    title: 'Gelatinous Syntax Ooze',
    encounterCount: 10,
    defaultTimerSeconds: 8 * 60, // 8 minutes
    codingProbability: 0.35,
  },
  intermediate: {
    name: 'Horned River Troll',
    bossName: 'River Troll Chieftain',
    title: 'Brute of the Mist Ford',
    encounterCount: 15,
    defaultTimerSeconds: 12 * 60, // 12 minutes
    codingProbability: 0.45,
  },
  advanced: {
    name: 'Mist-Wraith Stalker',
    bossName: 'Eclipse Wraith Lord',
    title: 'Dread Phantom of the Eclipse',
    encounterCount: 20,
    defaultTimerSeconds: 15 * 60, // 15 minutes
    codingProbability: 0.55,
  },
};

export const SYNTAX_VALLEY_QUESTION_BANK: SyntaxValleyQuestion[] = [
  {
    id: 'sv_q01',
    cloCode: 'CP1-CLO1',
    concept: 'Integer Truncation',
    prompt: 'What value is stored in `whole` after executing this C++ statement?',
    npcDialogue: 'Traveler! Our grain scale stores decimals into an `int` and our counts look off—what value does `whole` actually keep?',
    monsterFlavor: 'The beast lunges as floating-point mana collides with an integer shield!',
    code: 'int whole = 9.95;',
    options: ['9', '10', '9.95'],
    correctIndex: 0,
    explanation: 'Assigning a floating-point literal to an `int` truncates (drops) the decimal part without rounding, storing `9`.',
    codingChallenge: {
      instruction: 'Write a C++ statement declaring an integer variable named `whole` initialized to `9`.',
      starterCode: '// Declare int whole = 9;\n',
      requiredPatterns: [/\bint\b/, /\bwhole\b/, /=\s*9\s*;/],
      sampleSolution: 'int whole = 9;',
    },
  },
  {
    id: 'sv_q02',
    cloCode: 'CP1-CLO1',
    concept: 'Integer Division',
    prompt: 'What does `result` evaluate to in this C++ snippet?',
    npcDialogue: 'Adventurer, we split 7 rations across 2 scouts using `7 / 2` in C++. What number will `result` hold?',
    monsterFlavor: 'Two integer runes clash in mid-air—predict the quotient to strike true!',
    code: 'int result = 7 / 2;',
    options: ['3', '3.5', '4'],
    correctIndex: 0,
    explanation: 'Dividing two `int` values in C++ performs integer division, discarding the remainder to produce `3`.',
    codingChallenge: {
      instruction: 'Declare a `double` variable named `exact` that stores the decimal result of `7.0 / 2`.',
      starterCode: '// Use floating-point division for exact = 7.0 / 2\n',
      requiredPatterns: [/\b(double|float)\b/, /\bexact\b/, /7\.0\s*\/\s*2(\.0)?\s*;/],
      sampleSolution: 'double exact = 7.0 / 2;',
    },
  },
  {
    id: 'sv_q03',
    cloCode: 'CP1-CLO1',
    concept: 'Modulo Operator',
    prompt: 'What is the value of `rem` after this C++ expression runs?',
    npcDialogue: 'Help us pack 17 lanterns into crates of 5! How many lanterns remain in `rem`?',
    monsterFlavor: 'A modulo barrier pulses—compute the remainder to shatter it!',
    code: 'int rem = 17 % 5;',
    options: ['2', '3', '5'],
    correctIndex: 0,
    explanation: 'The modulo operator `%` returns the remainder of integer division: `17 = 5 * 3 + 2`, so `17 % 5 == 2`.',
    codingChallenge: {
      instruction: 'Write a C++ statement assigning the remainder of `17` divided by `5` to `int rem`.',
      starterCode: '// Compute remainder using %\n',
      requiredPatterns: [/\bint\b/, /\brem\b/, /17\s*%\s*5\s*;/],
      sampleSolution: 'int rem = 17 % 5;',
    },
  },
  {
    id: 'sv_q04',
    cloCode: 'CP1-CLO1',
    concept: 'Character Literals',
    prompt: 'Which C++ declaration correctly stores a single character grade?',
    npcDialogue: 'Our academy scribe forgot how C++ quotes single characters. Which declaration compiles cleanly?',
    monsterFlavor: 'Syntax shards rain down—pick the valid `char` rune!',
    code: '// Store the single character A',
    options: ["char grade = 'A';", 'char grade = "A";', 'int grade = "A";'],
    correctIndex: 0,
    explanation: 'In C++, `char` literals must use single quotes (`\'A\'`). Double quotes (`"A"`) create a C-string literal (`const char*`).',
    codingChallenge: {
      instruction: "Declare a `char` variable named `grade` initialized to `'A'`.",
      starterCode: '// Declare char grade\n',
      requiredPatterns: [/\bchar\b/, /\bgrade\b/, /=\s*'A'\s*;/],
      sampleSolution: "char grade = 'A';",
    },
  },
  {
    id: 'sv_q05',
    cloCode: 'CP1-CLO1',
    concept: 'Operator Precedence',
    prompt: 'What value is stored in `ans`?',
    npcDialogue: 'My apprentice computed `2 + 3 * 4` and got 20—wait, what does C++ actually store in `ans`?',
    monsterFlavor: 'Multiplication strikes before addition—calculate `ans` to parry!',
    code: 'int ans = 2 + 3 * 4;',
    options: ['14', '20', '24'],
    correctIndex: 0,
    explanation: 'Multiplication (`*`) has higher precedence than addition (`+`), so `3 * 4 = 12`, then `2 + 12 = 14`.',
    codingChallenge: {
      instruction: 'Declare `int ans` equal to `(2 + 3) * 4` so addition happens first.',
      starterCode: '// Force addition before multiplication using parentheses\n',
      requiredPatterns: [/\bint\b/, /\bans\b/, /\(\s*2\s*\+\s*3\s*\)\s*\*\s*4\s*;/],
      sampleSolution: 'int ans = (2 + 3) * 4;',
    },
  },
  {
    id: 'sv_q06',
    cloCode: 'CP1-CLO1',
    concept: 'Boolean Type',
    prompt: 'What is the value of `isReady` in this C++ expression?',
    npcDialogue: 'Our gate sensor checks `10 > 4 && 3 == 3`. Will `isReady` be `true` or `false`?',
    monsterFlavor: 'A boolean ward flickers—evaluate the truth value!',
    code: 'bool isReady = (10 > 4) && (3 == 3);',
    options: ['true', 'false', '10'],
    correctIndex: 0,
    explanation: 'Both `10 > 4` and `3 == 3` are `true`, so `true && true` evaluates to `true`.',
    codingChallenge: {
      instruction: 'Declare a `bool` variable named `isReady` initialized to `true`.',
      starterCode: '// Declare bool isReady\n',
      requiredPatterns: [/\bbool\b/, /\bisReady\b/, /=\s*true\s*;/],
      sampleSolution: 'bool isReady = true;',
    },
  },
  {
    id: 'sv_q07',
    cloCode: 'CP1-CLO1',
    concept: 'Constants (`const`)',
    prompt: 'What happens if you try to reassign a `const` variable in C++?',
    npcDialogue: 'I tried changing `MAX_HP` after marking it `const int MAX_HP = 100;`. Why did the compiler stop me?',
    monsterFlavor: 'An immutable seal blocks the path—name the C++ rule!',
    code: 'const int MAX_HP = 100;\nMAX_HP = 120;',
    options: ['Compilation error', 'MAX_HP becomes 120', 'MAX_HP resets to 0'],
    correctIndex: 0,
    explanation: 'Variables qualified with `const` are read-only after initialization; attempting to modify them causes a compile-time error.',
    codingChallenge: {
      instruction: 'Declare a read-only constant integer named `MAX_HP` set to `100`.',
      starterCode: '// Declare const int MAX_HP\n',
      requiredPatterns: [/\bconst\b/, /\bint\b/, /\bMAX_HP\b/, /=\s*100\s*;/],
      sampleSolution: 'const int MAX_HP = 100;',
    },
  },
  {
    id: 'sv_q08',
    cloCode: 'CP1-CLO1',
    concept: 'Compound Assignment',
    prompt: 'What is the final value of `gold`?',
    npcDialogue: 'A traveler started with 25 gold and earned `gold += 15;`. How much gold do they carry now?',
    monsterFlavor: 'Compound runes surge—track the updated variable!',
    code: 'int gold = 25;\ngold += 15;',
    options: ['40', '15', '25'],
    correctIndex: 0,
    explanation: '`gold += 15;` is shorthand for `gold = gold + 15;`, which updates `gold` from `25` to `40`.',
    codingChallenge: {
      instruction: 'Write a compound assignment statement that adds `15` to `gold`.',
      starterCode: '// Add 15 to gold using +=\n',
      requiredPatterns: [/\bgold\s*\+=\s*15\s*;/],
      sampleSolution: 'gold += 15;',
    },
  },
  {
    id: 'sv_q09',
    cloCode: 'CP1-CLO1',
    concept: 'Pre-Increment vs Post-Increment',
    prompt: 'What value is assigned to `y` in this C++ snippet?',
    npcDialogue: 'Our clockmaker wrote `int x = 5; int y = ++x;`. Does `y` receive `5` or `6`?',
    monsterFlavor: 'A time-rune ticks forward before assignment—predict `y`!',
    code: 'int x = 5;\nint y = ++x;',
    options: ['6', '5', '7'],
    correctIndex: 0,
    explanation: 'Pre-increment (`++x`) increments `x` to `6` first and then evaluates to the new value `6`.',
    codingChallenge: {
      instruction: 'Write a C++ statement that pre-increments `x` and assigns the result to `int y`.',
      starterCode: '// Declare int y using pre-increment on x\n',
      requiredPatterns: [/\bint\b/, /\by\b/, /=\s*\+\+x\s*;/],
      sampleSolution: 'int y = ++x;',
    },
  },
  {
    id: 'sv_q10',
    cloCode: 'CP1-CLO1',
    concept: 'Post-Increment',
    prompt: 'What value is assigned to `b` here?',
    npcDialogue: 'Now the clockmaker wrote `int a = 5; int b = a++;`. What does `b` receive?',
    monsterFlavor: 'Post-increment delays its surge—capture `b` accurately!',
    code: 'int a = 5;\nint b = a++;',
    options: ['5', '6', '4'],
    correctIndex: 0,
    explanation: 'Post-increment (`a++`) returns the original value `5` to `b` first, then increments `a` to `6`.',
    codingChallenge: {
      instruction: 'Write a C++ statement that increments `score` by 1 using the post-increment operator.',
      starterCode: '// Increment score using ++\n',
      requiredPatterns: [/\bscore\s*\+\+\s*;/],
      sampleSolution: 'score++;',
    },
  },
  {
    id: 'sv_q11',
    cloCode: 'CP1-CLO1',
    concept: 'Floating-Point Precision',
    prompt: 'Which C++ data type offers higher decimal precision (~15 digits vs ~7 digits)?',
    npcDialogue: 'Our surveyor needs high-precision coordinates for the valley map. Should they pick `float` or `double`?',
    monsterFlavor: 'Precision falters in the mist—choose the stronger floating type!',
    code: '// High-precision decimal coordinate\n??? latitude = 14.383123456789;',
    options: ['double', 'float', 'int'],
    correctIndex: 0,
    explanation: '`double` is 64-bit IEEE-754 (~15–17 significant digits), whereas `float` is 32-bit (~6–7 significant digits).',
    codingChallenge: {
      instruction: 'Declare a `double` variable named `pi` initialized to `3.14159`.',
      starterCode: '// Declare double pi\n',
      requiredPatterns: [/\bdouble\b/, /\bpi\b/, /=\s*3\.14159\s*;/],
      sampleSolution: 'double pi = 3.14159;',
    },
  },
  {
    id: 'sv_q12',
    cloCode: 'CP1-CLO1',
    concept: 'Valid Identifier Naming',
    prompt: 'Which of the following is a VALID C++ variable name?',
    npcDialogue: 'Our apprentice keeps getting syntax errors on variable names. Which identifier is legal in C++?',
    monsterFlavor: 'A malformed identifier triggers a trap—spot the legal name!',
    code: '// Choose the legal C++ identifier',
    options: ['player_hp2', '2nd_player', 'int'],
    correctIndex: 0,
    explanation: 'C++ identifiers cannot start with a digit (`2nd_player`) or be a reserved keyword (`int`). `player_hp2` is valid.',
    codingChallenge: {
      instruction: 'Declare an `int` variable named `player_hp2` set to `100`.',
      starterCode: '// Declare int player_hp2\n',
      requiredPatterns: [/\bint\b/, /\bplayer_hp2\b/, /=\s*100\s*;/],
      sampleSolution: 'int player_hp2 = 100;',
    },
  },
  {
    id: 'sv_q13',
    cloCode: 'CP1-CLO1',
    concept: 'Logical OR (`||`)',
    prompt: 'What does `canPass` evaluate to?',
    npcDialogue: 'The gate opens if `hasKey || isAdmin`. With `hasKey = false` and `isAdmin = true`, can we pass?',
    monsterFlavor: 'Twin sigils blaze—evaluate the logical OR gate!',
    code: 'bool hasKey = false;\nbool isAdmin = true;\nbool canPass = hasKey || isAdmin;',
    options: ['true', 'false', '0'],
    correctIndex: 0,
    explanation: 'Logical OR (`||`) evaluates to `true` when at least one operand is `true`.',
    codingChallenge: {
      instruction: 'Declare `bool canPass` equal to `hasKey || isAdmin`.',
      starterCode: '// Combine hasKey and isAdmin with ||\n',
      requiredPatterns: [/\bbool\b/, /\bcanPass\b/, /\bhasKey\s*\|\|\s*isAdmin\s*;/],
      sampleSolution: 'bool canPass = hasKey || isAdmin;',
    },
  },
  {
    id: 'sv_q14',
    cloCode: 'CP1-CLO1',
    concept: 'Logical NOT (`!`)',
    prompt: 'What is the value of `isOpen`?',
    npcDialogue: 'If `isLocked` is `false`, what does `!isLocked` produce?',
    monsterFlavor: 'An inversion spell flips the boolean rune!',
    code: 'bool isLocked = false;\nbool isOpen = !isLocked;',
    options: ['true', 'false', '-1'],
    correctIndex: 0,
    explanation: 'The logical NOT operator (`!`) negates a boolean value: `!false` is `true`.',
    codingChallenge: {
      instruction: 'Declare `bool isOpen` initialized to `!isLocked`.',
      starterCode: '// Negate isLocked using !\n',
      requiredPatterns: [/\bbool\b/, /\bisOpen\b/, /=\s*!isLocked\s*;/],
      sampleSolution: 'bool isOpen = !isLocked;',
    },
  },
  {
    id: 'sv_q15',
    cloCode: 'CP1-CLO1',
    concept: 'Explicit Type Casting',
    prompt: 'What does `ratio` equal when casting `a` to `double`?',
    npcDialogue: 'We cast `a` with `static_cast<double>(a) / b` where `a = 5` and `b = 2`. What is `ratio`?',
    monsterFlavor: 'Type-casting magic bends integer division into decimal precision!',
    code: 'int a = 5, b = 2;\ndouble ratio = static_cast<double>(a) / b;',
    options: ['2.5', '2', '3'],
    correctIndex: 0,
    explanation: 'Casting `a` to `double` promotes the division to floating-point division, producing `2.5`.',
    codingChallenge: {
      instruction: 'Write a C++ declaration `double ratio = static_cast<double>(a) / b;`.',
      starterCode: '// Cast a to double before dividing by b\n',
      requiredPatterns: [/\bdouble\b/, /\bratio\b/, /static_cast\s*<\s*double\s*>\s*\(\s*a\s*\)\s*\/\s*b\s*;/],
      sampleSolution: 'double ratio = static_cast<double>(a) / b;',
    },
  },
  {
    id: 'sv_q16',
    cloCode: 'CP1-CLO1',
    concept: 'ASCII Character Math',
    prompt: 'In ASCII, `\'A\'` is 65. What character does `nextLetter` store?',
    npcDialogue: 'Our cipher shifts `\'A\'` by `+ 2`. Which letter lands in `nextLetter`?',
    monsterFlavor: 'Ancient ASCII runes shift in sequence—decode `nextLetter`!',
    code: "char nextLetter = 'A' + 2;",
    options: ["'C'", "'B'", "'A2'"],
    correctIndex: 0,
    explanation: '`\'A\'` has ASCII code 65; `65 + 2 = 67`, which is the character `\'C\'`.',
    codingChallenge: {
      instruction: "Declare `char nextLetter` initialized to `'A' + 2`.",
      starterCode: "// Shift 'A' by 2\n",
      requiredPatterns: [/\bchar\b/, /\bnextLetter\b/, /=\s*'A'\s*\+\s*2\s*;/],
      sampleSolution: "char nextLetter = 'A' + 2;",
    },
  },
  {
    id: 'sv_q17',
    cloCode: 'CP1-CLO1',
    concept: 'Relational Equality (`==` vs `=`)',
    prompt: 'Which operator compares two values for equality in C++ without overwriting a variable?',
    npcDialogue: 'My ledger keeps overwriting `x` instead of checking it! Which operator checks equality?',
    monsterFlavor: 'Beware the assignment trap—choose the equality operator!',
    code: '// Check if x equals 10\nbool same = (x ??? 10);',
    options: ['==', '=', '!='],
    correctIndex: 0,
    explanation: '`==` tests equality, while single `=` performs assignment.',
    codingChallenge: {
      instruction: 'Declare `bool same` that checks whether `x` equals `10`.',
      starterCode: '// Compare x with 10 using ==\n',
      requiredPatterns: [/\bbool\b/, /\bsame\b/, /\bx\s*==\s*10\b/, /;/],
      sampleSolution: 'bool same = (x == 10);',
    },
  },
  {
    id: 'sv_q18',
    cloCode: 'CP1-CLO1',
    concept: 'Variable Reassignment Order',
    prompt: 'What is the final value of `energy`?',
    npcDialogue: 'Track our beacon energy step by step: starts at 10, doubles, then loses 6.',
    monsterFlavor: 'Sequential surges alter the crystal—compute the final state!',
    code: 'int energy = 10;\nenergy = energy * 2;\nenergy = energy - 6;',
    options: ['14', '8', '20'],
    correctIndex: 0,
    explanation: '`10 * 2 = 20`, then `20 - 6 = 14`.',
    codingChallenge: {
      instruction: 'Write a C++ statement that subtracts `6` from `energy` using `-=`.',
      starterCode: '// Subtract 6 from energy\n',
      requiredPatterns: [/\benergy\s*-=\s*6\s*;/],
      sampleSolution: 'energy -= 6;',
    },
  },
  {
    id: 'sv_q19',
    cloCode: 'CP1-CLO1',
    concept: 'Modulo Parity Check',
    prompt: 'What is `isEven` when `num = 14`?',
    npcDialogue: 'We test even numbers with `num % 2 == 0`. What does `isEven` store for `14`?',
    monsterFlavor: 'A parity sigil lights up—determine its boolean output!',
    code: 'int num = 14;\nbool isEven = (num % 2 == 0);',
    options: ['true', 'false', '2'],
    correctIndex: 0,
    explanation: '`14 % 2` is `0`, and `0 == 0` is `true`.',
    codingChallenge: {
      instruction: 'Declare `bool isEven` checking if `num % 2 == 0`.',
      starterCode: '// Check if num is even\n',
      requiredPatterns: [/\bbool\b/, /\bisEven\b/, /\bnum\s*%\s*2\s*==\s*0\b/, /;/],
      sampleSolution: 'bool isEven = (num % 2 == 0);',
    },
  },
  {
    id: 'sv_q20',
    cloCode: 'CP1-CLO1',
    concept: 'String Type (`std::string`)',
    prompt: 'What value does `fullName` contain after concatenation?',
    npcDialogue: 'Our town registry joins `"Ada"` + `" "` + `"Lovelace"`. What does `fullName` hold?',
    monsterFlavor: 'String threads weave together—read the resulting name!',
    code: 'string first = "Ada";\nstring fullName = first + " Lovelace";',
    options: ['"Ada Lovelace"', '"AdaLovelace"', '"Lovelace Ada"'],
    correctIndex: 0,
    explanation: 'The `+` operator concatenates `std::string` values in order, preserving the leading space in `" Lovelace"`.',
    codingChallenge: {
      instruction: 'Declare `string hero` initialized to `"Ada"`.',
      starterCode: '// Declare string hero\n',
      requiredPatterns: [/\b(std::)?string\b/, /\bhero\b/, /=\s*"Ada"\s*;/],
      sampleSolution: 'string hero = "Ada";',
    },
  },
  {
    id: 'sv_q21',
    cloCode: 'CP1-CLO1',
    concept: 'Size of Data Types (`sizeof`)',
    prompt: 'How many bytes does a `char` ALWAYS occupy in C++?',
    npcDialogue: 'Our memory keeper is budgeting bytes. By the C++ standard, what is `sizeof(char)`?',
    monsterFlavor: 'Memory blocks compress—state the exact byte size of `char`!',
    code: 'size_t bytes = sizeof(char);',
    options: ['1', '4', '8'],
    correctIndex: 0,
    explanation: 'The C++ standard guarantees `sizeof(char) == 1` byte on every platform.',
    codingChallenge: {
      instruction: 'Declare `int bytes` initialized to `sizeof(char)`.',
      starterCode: '// Store sizeof(char) in int bytes\n',
      requiredPatterns: [/\b(int|size_t)\b/, /\bbytes\b/, /=\s*sizeof\s*\(\s*char\s*\)\s*;/],
      sampleSolution: 'int bytes = sizeof(char);',
    },
  },
  {
    id: 'sv_q22',
    cloCode: 'CP1-CLO1',
    concept: 'Combined Precedence & Modulo',
    prompt: 'What is stored in `val`?',
    npcDialogue: 'Help verify this expression: `10 + 13 % 4`. What value does `val` store?',
    monsterFlavor: 'Modulo strikes before addition—calculate `val`!',
    code: 'int val = 10 + 13 % 4;',
    options: ['11', '3', '1'],
    correctIndex: 0,
    explanation: '`%` has higher precedence than `+`. `13 % 4 = 1`, then `10 + 1 = 11`.',
    codingChallenge: {
      instruction: 'Declare `int val` equal to `10 + 13 % 4`.',
      starterCode: '// Declare int val\n',
      requiredPatterns: [/\bint\b/, /\bval\b/, /10\s*\+\s*13\s*%\s*4\s*;/],
      sampleSolution: 'int val = 10 + 13 % 4;',
    },
  },
  {
    id: 'sv_q23',
    cloCode: 'CP1-CLO1',
    concept: 'Swapping Two Variables',
    prompt: 'After these three lines run with `a = 3` and `b = 8`, what is `a`?',
    npcDialogue: 'Our merchant swapped two crate labels using `temp`. What ends up inside `a`?',
    monsterFlavor: 'Variables trade places in a flash—track `a`!',
    code: 'int a = 3, b = 8;\nint temp = a;\na = b;\nb = temp;',
    options: ['8', '3', '11'],
    correctIndex: 0,
    explanation: '`temp` saves `3`, `a = b` sets `a` to `8`, and `b = temp` sets `b` to `3`.',
    codingChallenge: {
      instruction: 'Write the first swap line: declare `int temp` initialized to `a`.',
      starterCode: '// Save a into int temp\n',
      requiredPatterns: [/\bint\b/, /\btemp\b/, /=\s*a\s*;/],
      sampleSolution: 'int temp = a;',
    },
  },
  {
    id: 'sv_q24',
    cloCode: 'CP1-CLO1',
    concept: 'Compound Multiplication (`*=`)',
    prompt: 'What is `power` after executing `power *= 3;`?',
    npcDialogue: 'Our forge multiplies crystal power by 3 when `power = 4`. What is the new `power`?',
    monsterFlavor: 'Power triples in an instant—name the result to counter!',
    code: 'int power = 4;\npower *= 3;',
    options: ['12', '7', '64'],
    correctIndex: 0,
    explanation: '`power *= 3;` multiplies `power` (`4`) by `3`, storing `12`.',
    codingChallenge: {
      instruction: 'Write a compound assignment statement multiplying `power` by `3`.',
      starterCode: '// Multiply power by 3 using *=\n',
      requiredPatterns: [/\bpower\s*\*=\s*3\s*;/],
      sampleSolution: 'power *= 3;',
    },
  },
];

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Generates a randomized, anti-cheat encounter sequence for Syntax Valley.
 * - Easy: 10 encounters, Intermediate: 15 encounters, Advanced: 20 encounters
 * - Shuffles questions AND answer choices per run
 * - Probabilistically rolls Monster vs. Civilian NPC:
 *     - Monster encounters => Live C++ Coding challenges
 *     - Civilian NPC encounters => Multiple-Choice dialogue challenges
 */
export function generateSyntaxValleyRun(tier: GameDifficultyTier): GeneratedSyntaxEncounter[] {
  const config = SYNTAX_VALLEY_MONSTERS[tier];
  const selectedQuestions = shuffleArray(SYNTAX_VALLEY_QUESTION_BANK).slice(0, config.encounterCount);

  return selectedQuestions.map((question, idx) => {
    const isFinalBoss = idx === selectedQuestions.length - 1;
    // Monster probability scales with difficulty (Easy 50%, Intermediate 60%, Advanced 70%); Final Stage is ALWAYS a Boss!
    const monsterProb = tier === 'easy' ? 0.5 : tier === 'intermediate' ? 0.6 : 0.7;
    const isMonster = isFinalBoss ? true : Math.random() < monsterProb;
    const npc = !isMonster
      ? SYNTAX_VALLEY_NPCS[Math.floor(Math.random() * SYNTAX_VALLEY_NPCS.length)]
      : undefined;

    const rawOptions = question.options.map((label, optIdx) => ({
      id: `${question.id}_opt_${optIdx}`,
      label,
      isCorrect: optIdx === question.correctIndex,
    }));

    return {
      encounterNumber: idx + 1,
      question,
      kind: isMonster ? 'monster' : 'npc',
      mode: isMonster ? 'coding' : 'multiple_choice',
      isBoss: isFinalBoss,
      npcName: npc?.name,
      npcRole: npc?.role,
      shuffledOptions: shuffleArray(rawOptions),
    };
  });
}

/**
 * Evaluates a student's live C++ code submission against the question's required patterns.
 */
export function evaluateSyntaxCodingAnswer(
  question: SyntaxValleyQuestion,
  studentCode: string
): { isCorrect: boolean; feedback: string } {
  const cleaned = String(studentCode || '')
    .replace(/\/\/.*$/gm, '') // strip single-line comments
    .replace(/\/\*[\s\S]*?\*\//g, '') // strip block comments
    .trim();

  if (!cleaned) {
    return {
      isCorrect: false,
      feedback: 'No C++ code was entered. Write your C++ statement before striking!',
    };
  }

  if (question.codingChallenge.forbiddenPatterns) {
    for (const forbidden of question.codingChallenge.forbiddenPatterns) {
      if (forbidden.test(cleaned)) {
        return {
          isCorrect: false,
          feedback: `Your code used a disallowed pattern. Expected something like: ${question.codingChallenge.sampleSolution}`,
        };
      }
    }
  }

  const allMatched = question.codingChallenge.requiredPatterns.every((pattern) =>
    pattern.test(cleaned)
  );

  if (allMatched) {
    return {
      isCorrect: true,
      feedback: `Valid C++ code! Your solution matches the required ${question.concept} syntax.`,
    };
  }

  return {
    isCorrect: false,
    feedback: `Syntax mismatch for ${question.concept}. Example valid C++: ${question.codingChallenge.sampleSolution}`,
  };
}
