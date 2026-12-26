import { XpLevel, Badge, Topic, UnifiedQuest } from '@/types';

export const XP_LEVELS: XpLevel[] = [
  { level: 1, min_xp: 0, title: 'Freshman Coder' },
  { level: 2, min_xp: 200, title: 'Script Apprentice' },
  { level: 3, min_xp: 400, title: 'Bug Hunter' },
  { level: 4, min_xp: 600, title: 'Logic Weaver' },
  { level: 5, min_xp: 800, title: 'Algorithm Adept' },
  { level: 6, min_xp: 1000, title: 'Data Artisan' },
  { level: 7, min_xp: 1200, title: 'System Architect' },
  { level: 8, min_xp: 1400, title: 'Code Sage' },
  { level: 9, min_xp: 1600, title: 'Tech Virtuoso' },
  { level: 10, min_xp: 1800, title: 'CITCS Legend' },
];

export const PILOT_SUBJECTS = [
  {
    code: 'CP1',
    name: 'Computer Programming 1',
    description: 'Foundations of logic, syntax, control structures, modular functions, and arrays in C++/Java.',
    icon: 'Terminal',
  },
];

export const INITIAL_BADGES: Partial<Badge>[] = [
  {
    name: 'First Commit',
    description: 'Submit your very first quest in Computer Programming 1',
    badge_type: 'milestone',
    rule_json: { type: 'quest_count', count: 1 },
  },
  {
    name: 'Syntax Slayer',
    description: 'Complete 10 quests in Computer Programming 1',
    badge_type: 'quest',
    rule_json: { type: 'quest_count', subject_code: 'CP1', count: 10 },
  },
  {
    name: 'Streak Warrior',
    description: 'Maintain a 7-day continuous learning streak',
    badge_type: 'streak',
    rule_json: { type: 'streak', days: 7 },
  },
  {
    name: 'Flawless Code',
    description: 'Achieve an average score of 95%+ across 5 graded quests',
    badge_type: 'score',
    rule_json: { type: 'avg_score', min_avg: 95, min_quests: 5 },
  },
];

export const AT_RISK_THRESHOLDS = {
  INACTIVITY_DAYS: 7,
  MIN_COMPLETION_RATE: 0.30, // 30%
  SEMESTER_PROGRESS_CHECK: 0.50, // 50%
  FAILING_SCORE_AVERAGE: 60, // below 60%
  MIN_GRADED_FOR_FAIL_CHECK: 3,
};

// ==============================================================================
// CANONICAL TOPICS FOR UNIFIED GAMIFIED INTERVENTION
// Covers: Computer Programming 1, Data Structures, Database Management
// ==============================================================================

export const CANONICAL_TOPICS: Topic[] = [
  // ── Computer Programming 1 (CP1) ───────────────────────────────────────────
  {
    id: 'cp1_variables',
    subject_code: 'CP1',
    name: 'Variables, Types & Expressions',
    description: 'Data typing, variable declarations, memory sizing, and arithmetic/logical operations in C++/Java.',
    order_index: 1,
    realm_title: 'Syntax Valley',
    icon_name: 'Binary',
  },
  {
    id: 'cp1_conditionals',
    subject_code: 'CP1',
    name: 'Control Structures & Branching',
    description: 'Decision making with if, if-else, nested conditionals, ternary operators, and switch statements.',
    order_index: 2,
    realm_title: 'Logic Gate Keep',
    icon_name: 'GitBranch',
  },
  {
    id: 'cp1_loops',
    subject_code: 'CP1',
    name: 'Iteration & Loops',
    description: 'Definite and indefinite iteration using while, do-while, and for loops, avoiding infinite traps.',
    order_index: 3,
    realm_title: 'Looping Labyrinth',
    icon_name: 'RotateCw',
  },
  {
    id: 'cp1_functions',
    subject_code: 'CP1',
    name: 'Modular Functions & Scope',
    description: 'Function prototypes, pass-by-value vs pass-by-reference, scope resolution, and return mechanics.',
    order_index: 4,
    realm_title: 'Function Forge',
    icon_name: 'Wrench',
  },
  {
    id: 'cp1_arrays',
    subject_code: 'CP1',
    name: 'Arrays & Memory Blocks',
    description: 'Linear arrays, indexing, boundary checks, zero-indexing, and multidimensional matrix storage.',
    order_index: 5,
    realm_title: 'Array Apothecary',
    icon_name: 'Layers',
  },
];

// ==============================================================================
// PRE-SEEDED CANONICAL INTERVENTION QUESTS (Self-Evaluating, Zero-Prof Dependency)
// ==============================================================================

export const CANONICAL_INTERVENTION_QUESTS: UnifiedQuest[] = [
  // ── CP1 Quests ─────────────────────────────────────────────────────────────
  {
    id: 'quest_cp1_var_1',
    subject_id: 'cp1',
    title: 'Variables & Data Type Precision',
    description: 'Master memory allocation differences between int, float, double, and char, and prevent integer overflow.',
    quest_type: 'activity',
    xp_reward: 120,
    max_score: 100,
    order_index: 1,
    is_published: true,
    due_date: null,
    created_at: '2026-01-10T08:00:00.000Z',
    topic_id: 'cp1_variables',
    topic_name: 'Variables, Types & Expressions',
    difficulty_tier: 'foundational',
    interactive_data: {
      exercise_type: 'quiz',
      concept_summary: 'Variables are named storage locations in memory. Choosing the right data type ensures optimal memory utilization and prevents truncation or overflow errors.',
      key_takeaways: [
        'An int in standard C++ typically occupies 4 bytes (-2.1B to +2.1B).',
        'Float provides ~7 decimal digits of precision, while double provides ~15.',
        'Char stores an ASCII value internally as an 8-bit integer.',
      ],
      quiz_questions: [
        {
          id: 'cp1_q1',
          question: 'What happens when you assign the float value 9.99 to an integer variable in C++?',
          options: [
            'It rounds up to 10 automatically',
            'It truncates the fractional part, resulting in 9',
            'It triggers a compiler syntax error',
            'It results in undefined memory behavior',
          ],
          correct_option_index: 1,
          explanation: 'Assigning a floating-point number to an integer causes implicit truncation; the fractional digits are discarded.',
        },
        {
          id: 'cp1_q2',
          question: 'Which data type is most appropriate to store the letter grade of a student?',
          options: ['string', 'float', 'char', 'int'],
          correct_option_index: 2,
          explanation: 'A single character like "A" or "B" is most efficiently stored using a 1-byte char.',
        },
      ],
      code_verification: {
        language: 'cpp',
        starter_code: '// Declare an integer age and character grade\n#include <iostream>\nusing namespace std;\n\nint main() {\n    // TODO: declare int studentAge = 19;\n    // TODO: declare char letterGrade = \'A\';\n\n    return 0;\n}',
        required_keywords: ['int', 'char', 'studentAge', 'letterGrade'],
        solution_hint: 'Declare the variables with the exact names studentAge and letterGrade.',
        sample_solution: 'int studentAge = 19;\nchar letterGrade = \'A\';',
      },
    },
  },
  {
    id: 'quest_cp1_loop_1',
    subject_id: 'cp1',
    title: 'The Loop Gate: Definite & Indefinite Iteration',
    description: 'Diagnose and implement counted for-loops and sentinel-controlled while-loops without infinite execution.',
    quest_type: 'activity',
    xp_reward: 150,
    max_score: 100,
    order_index: 2,
    is_published: true,
    due_date: null,
    created_at: '2026-01-11T08:00:00.000Z',
    topic_id: 'cp1_loops',
    topic_name: 'Iteration & Loops',
    difficulty_tier: 'intermediate',
    interactive_data: {
      exercise_type: 'quiz',
      concept_summary: 'Loops allow a block of code to repeat while a condition holds true. For-loops are ideal when the number of iterations is known; while-loops are suited for state-driven condition checks.',
      key_takeaways: [
        'A for loop comprises initialization, condition check, and increment/decrement.',
        'A while loop checks its condition prior to executing the body.',
        'A do-while loop always executes the body at least once.',
      ],
      quiz_questions: [
        {
          id: 'cp1_lq1',
          question: 'How many times does the loop execute: for(int i = 0; i < 5; i++)?',
          options: ['4 times', '5 times', '6 times', 'Infinite'],
          correct_option_index: 1,
          explanation: 'The index i takes values 0, 1, 2, 3, 4, which is exactly 5 iterations.',
        },
        {
          id: 'cp1_lq2',
          question: 'Which loop guarantees that its body is executed at least once regardless of the condition?',
          options: ['while loop', 'for loop', 'do-while loop', 'nested loop'],
          correct_option_index: 2,
          explanation: 'In a do-while loop, the test condition is evaluated after the block execution.',
        },
      ],
      code_verification: {
        language: 'cpp',
        starter_code: '#include <iostream>\nusing namespace std;\n\nint main() {\n    // TODO: Write a for loop that iterates from 1 to 10\n\n    return 0;\n}',
        required_keywords: ['for', '<=', '10'],
        solution_hint: 'Use a standard for loop syntax: for (int i = 1; i <= 10; i++)',
        sample_solution: 'for (int i = 1; i <= 10; i++) { cout << i << endl; }',
      },
    },
  },
  {
    id: 'quest_cp1_func_1',
    subject_id: 'cp1',
    title: 'Function Architecture: Parameters & Return',
    description: 'Implement reusable modular functions, distinguish between call-by-value and call-by-reference.',
    quest_type: 'activity',
    xp_reward: 150,
    max_score: 100,
    order_index: 3,
    is_published: true,
    due_date: null,
    created_at: '2026-01-12T08:00:00.000Z',
    topic_id: 'cp1_functions',
    topic_name: 'Modular Functions & Scope',
    difficulty_tier: 'intermediate',
    interactive_data: {
      exercise_type: 'quiz',
      concept_summary: 'Functions modularize code into distinct, reusable tasks. Pass-by-reference (&) allows a function to modify the caller’s original variable without copying memory.',
      key_takeaways: [
        'Void functions do not return a value.',
        'Pass-by-value copies the argument, protecting the original variable from modification.',
        'Pass-by-reference passes an alias, enabling in-place mutations.',
      ],
      quiz_questions: [
        {
          id: 'cp1_fq1',
          question: 'In C++, what symbol in the parameter list specifies that a parameter is passed by reference?',
          options: ['*', '&', '%', '$'],
          correct_option_index: 1,
          explanation: 'The ampersand (&) declares a reference parameter in C++.',
        },
      ],
      code_verification: {
        language: 'cpp',
        starter_code: '// Define a function named calculateTotal\nint calculateTotal(int price, int quantity) {\n    // TODO: return the product of price and quantity\n}',
        required_keywords: ['return', 'price', '*', 'quantity'],
        solution_hint: 'Return price * quantity;',
        sample_solution: 'return price * quantity;',
      },
    },
  },

  // ── DS Quests ──────────────────────────────────────────────────────────────
  {
    id: 'quest_ds_ptr_1',
    subject_id: 'ds',
    title: 'Pointers & Dynamic Memory Allocation',
    description: 'Conquer memory addresses, the dereference operator (*), and heap memory management.',
    quest_type: 'activity',
    xp_reward: 180,
    max_score: 100,
    order_index: 1,
    is_published: true,
    due_date: null,
    created_at: '2026-01-15T08:00:00.000Z',
    topic_id: 'ds_pointers',
    topic_name: 'Pointers & Dynamic Memory',
    difficulty_tier: 'intermediate',
    interactive_data: {
      exercise_type: 'quiz',
      concept_summary: 'A pointer is a variable that holds the physical address of another variable. The address-of operator (&) extracts an address, and the asterisk (*) dereferences it.',
      key_takeaways: [
        'Pointers must be initialized; uninitialized pointers can crash programs.',
        'Memory allocated with new must be released with delete to avoid memory leaks.',
        'A nullptr indicates a pointer that currently references no valid memory.',
      ],
      quiz_questions: [
        {
          id: 'ds_pq1',
          question: 'If int x = 42; and int* ptr = &x;, what expression yields the value 42?',
          options: ['ptr', '&ptr', '*ptr', '&x*'],
          correct_option_index: 2,
          explanation: '*ptr dereferences the pointer, reading the value stored at the memory address of x.',
        },
        {
          id: 'ds_pq2',
          question: 'What occurs if dynamically allocated memory via "new" is never freed with "delete"?',
          options: ['Syntax Error', 'Segmentation Fault immediately', 'Memory Leak', 'Stack Overflow'],
          correct_option_index: 2,
          explanation: 'Failing to deallocate heap memory causes a memory leak, steadily consuming RAM.',
        },
      ],
      code_verification: {
        language: 'cpp',
        starter_code: 'int number = 100;\n// TODO: Declare a pointer ptr pointing to number\n// TODO: Use *ptr to change number to 200',
        required_keywords: ['int*', '&number', '*ptr', '200'],
        solution_hint: 'int* ptr = &number; *ptr = 200;',
        sample_solution: 'int* ptr = &number;\n*ptr = 200;',
      },
    },
  },
  {
    id: 'quest_ds_link_1',
    subject_id: 'ds',
    title: 'Linked List Traversal & Node Chaining',
    description: 'Build linked nodes containing data and next pointers; implement forward traversal without losing the head.',
    quest_type: 'activity',
    xp_reward: 200,
    max_score: 100,
    order_index: 2,
    is_published: true,
    due_date: null,
    created_at: '2026-01-16T08:00:00.000Z',
    topic_id: 'ds_linked_lists',
    topic_name: 'Linked List Architecture',
    difficulty_tier: 'advanced',
    interactive_data: {
      exercise_type: 'quiz',
      concept_summary: 'Unlike contiguous arrays, linked lists store elements non-contiguously in memory, linked via pointers. Each node contains data and a pointer to the successor.',
      key_takeaways: [
        'Insertion and deletion at the head of a linked list is O(1).',
        'Accessing the k-th element requires linear traversal, resulting in O(n) access time.',
        'Always preserve the head pointer; advancing head directly loses the list.',
      ],
      quiz_questions: [
        {
          id: 'ds_lq1',
          question: 'What is the worst-case time complexity to search for an item in a singly linked list with n nodes?',
          options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
          correct_option_index: 2,
          explanation: 'Because linked lists cannot be indexed directly, sequential traversal of up to n nodes is required.',
        },
        {
          id: 'ds_lq2',
          question: 'In a singly linked list, what does the next pointer of the tail node point to?',
          options: ['The head node', 'nullptr (or NULL)', 'Itself', 'Undefined random address'],
          correct_option_index: 1,
          explanation: 'In a standard linear singly linked list, the final node’s next pointer is nullptr, denoting the end of the chain.',
        },
      ],
      code_verification: {
        language: 'cpp',
        starter_code: 'struct Node {\n    int data;\n    Node* next;\n};\n\nvoid printList(Node* head) {\n    Node* current = head;\n    // TODO: Write a while loop to traverse while current is not null\n}',
        required_keywords: ['while', 'current', '!=', 'nullptr', 'current->next'],
        solution_hint: 'while (current != nullptr) { cout << current->data; current = current->next; }',
        sample_solution: 'while (current != nullptr) {\n    cout << current->data << " ";\n    current = current->next;\n}',
      },
    },
  },
  {
    id: 'quest_ds_tree_1',
    subject_id: 'ds',
    title: 'Binary Search Tree Ordering & In-Order Traversal',
    description: 'Verify BST invariants where left descendants are smaller and right descendants are larger than the root.',
    quest_type: 'activity',
    xp_reward: 200,
    max_score: 100,
    order_index: 3,
    is_published: true,
    due_date: null,
    created_at: '2026-01-17T08:00:00.000Z',
    topic_id: 'ds_trees',
    topic_name: 'Binary Search Trees & Traversals',
    difficulty_tier: 'advanced',
    interactive_data: {
      exercise_type: 'quiz',
      concept_summary: 'In a Binary Search Tree (BST), for every node N: all keys in N’s left subtree are strictly smaller, and all keys in N’s right subtree are strictly greater. In-order traversal of a BST yields sorted order.',
      key_takeaways: [
        'In-order traversal visits: Left -> Root -> Right.',
        'In a balanced BST, search, insert, and delete take O(log n) time.',
        'Degenerate unbalanced BSTs degrade to O(n) linked list behavior.',
      ],
      quiz_questions: [
        {
          id: 'ds_tq1',
          question: 'Which tree traversal algorithm produces the elements of a Binary Search Tree in ascending sorted order?',
          options: ['Pre-order', 'In-order', 'Post-order', 'Breadth-first'],
          correct_option_index: 1,
          explanation: 'In-order traversal (Left, Root, Right) naturally traverses a BST in ascending numerical order.',
        },
      ],
      code_verification: {
        language: 'cpp',
        starter_code: '// In-order traversal helper: Left, Root, Right\nvoid inOrder(TreeNode* root) {\n    if (root == nullptr) return;\n    // TODO: recurse left, print root->val, recurse right\n}',
        required_keywords: ['inOrder(root->left)', 'inOrder(root->right)'],
        solution_hint: 'inOrder(root->left); cout << root->val; inOrder(root->right);',
        sample_solution: 'inOrder(root->left);\ncout << root->val << " ";\ninOrder(root->right);',
      },
    },
  },

  // ── DBM Quests ─────────────────────────────────────────────────────────────
  {
    id: 'quest_dbm_norm_1',
    subject_id: 'dbm',
    title: '3NF Normalization: Banishing Redundancy & Anomalies',
    description: 'Break unnormalized tables into First, Second, and Third Normal Form to eliminate transitive dependencies.',
    quest_type: 'activity',
    xp_reward: 180,
    max_score: 100,
    order_index: 1,
    is_published: true,
    due_date: null,
    created_at: '2026-01-20T08:00:00.000Z',
    topic_id: 'dbm_normalization',
    topic_name: '3NF Normalization & Anomalies',
    difficulty_tier: 'intermediate',
    interactive_data: {
      exercise_type: 'quiz',
      concept_summary: 'Database normalization organizes attributes to reduce redundancy and improve data integrity. 3NF ensures every non-key attribute depends solely on the primary key, directly and non-transitively.',
      key_takeaways: [
        '1NF requires atomic (indivisible) column values and unique row identifiers.',
        '2NF requires 1NF and no partial dependencies on composite primary keys.',
        '3NF requires 2NF and no transitive dependencies (no non-key attribute depending on another non-key).',
      ],
      quiz_questions: [
        {
          id: 'dbm_nq1',
          question: 'What type of dependency is eliminated when converting a table from 2NF to 3NF?',
          options: ['Partial dependency', 'Transitive dependency', 'Join dependency', 'Multivalued dependency'],
          correct_option_index: 1,
          explanation: '3NF eliminates transitive dependencies (where non-key column A determines non-key column B).',
        },
        {
          id: 'dbm_nq2',
          question: 'If a table column stores a comma-separated list of phone numbers, which normal form is violated?',
          options: ['First Normal Form (1NF)', 'Second Normal Form (2NF)', 'Third Normal Form (3NF)', 'BCNF'],
          correct_option_index: 0,
          explanation: '1NF demands atomic values. Storing multiple values in one cell directly violates 1NF.',
        },
      ],
      code_verification: {
        language: 'sql',
        starter_code: '-- Design a 3NF student table with proper primary key constraint\nCREATE TABLE students (\n    -- TODO: student_id UUID PRIMARY KEY,\n    -- TODO: email TEXT NOT NULL UNIQUE\n);',
        required_keywords: ['PRIMARY KEY', 'NOT NULL'],
        solution_hint: 'Ensure PRIMARY KEY is declared on student_id.',
        sample_solution: 'student_id UUID PRIMARY KEY,\nemail TEXT NOT NULL UNIQUE',
      },
    },
  },
  {
    id: 'quest_dbm_join_1',
    subject_id: 'dbm',
    title: 'The Relational Nexus: Mastering Multi-Table JOINs',
    description: 'Combine data across students, enrollments, and subjects using INNER and LEFT OUTER JOINs.',
    quest_type: 'activity',
    xp_reward: 200,
    max_score: 100,
    order_index: 2,
    is_published: true,
    due_date: null,
    created_at: '2026-01-21T08:00:00.000Z',
    topic_id: 'dbm_sql_joins',
    topic_name: 'Multi-Table JOINs & Aggregations',
    difficulty_tier: 'intermediate',
    interactive_data: {
      exercise_type: 'quiz',
      concept_summary: 'SQL JOIN clauses correlate rows from two or more tables based on related keys. An INNER JOIN keeps matching records, while a LEFT JOIN preserves all left-table rows with NULLs for missing matches.',
      key_takeaways: [
        'INNER JOIN returns only rows where the join condition evaluates to TRUE.',
        'LEFT OUTER JOIN retains all rows from the left table regardless of a match.',
        'Aggregations (COUNT, SUM, AVG) group rows and are filtered via HAVING, not WHERE.',
      ],
      quiz_questions: [
        {
          id: 'dbm_jq1',
          question: 'Which JOIN returns all students, even those who have zero enrollments in any subject?',
          options: ['INNER JOIN', 'RIGHT JOIN', 'LEFT JOIN', 'CROSS JOIN'],
          correct_option_index: 2,
          explanation: 'When querying FROM students LEFT JOIN enrollments, all students are preserved even without matching enrollments.',
        },
        {
          id: 'dbm_jq2',
          question: 'To filter grouped aggregate results (e.g. showing only subjects with COUNT(*) > 5), which clause is used?',
          options: ['WHERE', 'HAVING', 'GROUP BY', 'ORDER BY'],
          correct_option_index: 1,
          explanation: 'The HAVING clause filters aggregated groups; the WHERE clause filters rows prior to aggregation.',
        },
      ],
      code_verification: {
        language: 'sql',
        starter_code: '-- Query student display_name and subject name\nSELECT p.display_name, s.name\nFROM profiles p\n-- TODO: INNER JOIN enrollments e ON e.student_id = p.id\n-- TODO: INNER JOIN subjects s ON s.id = e.subject_id',
        required_keywords: ['JOIN', 'ON'],
        solution_hint: 'Use INNER JOIN enrollments e ON e.student_id = p.id',
        sample_solution: 'INNER JOIN enrollments e ON e.student_id = p.id\nINNER JOIN subjects s ON s.id = e.subject_id;',
      },
    },
  },
  {
    id: 'quest_dbm_acid_1',
    subject_id: 'dbm',
    title: 'ACID Fortress: Transactions & Concurrency Control',
    description: 'Ensure data consistency under concurrent modifications using atomic BEGIN, COMMIT, and ROLLBACK blocks.',
    quest_type: 'activity',
    xp_reward: 190,
    max_score: 100,
    order_index: 3,
    is_published: true,
    due_date: null,
    created_at: '2026-01-22T08:00:00.000Z',
    topic_id: 'dbm_transactions',
    topic_name: 'Transactions, ACID & Indexing',
    difficulty_tier: 'advanced',
    interactive_data: {
      exercise_type: 'quiz',
      concept_summary: 'Database transactions bundle multiple operations into an atomic unit. If any operation within the transaction fails, the entire transaction rolls back, leaving no half-finished mutations.',
      key_takeaways: [
        'Atomicity: All operations succeed, or none do.',
        'Consistency: Transactions transition the database from one valid state to another.',
        'Isolation: Concurrent transactions execute without mutual interference.',
        'Durability: Committed transactions persist even across server crashes.',
      ],
      quiz_questions: [
        {
          id: 'dbm_aq1',
          question: 'If a bank transfer deducts funds from Account A but fails before crediting Account B, which ACID property ensures Account A is refunded?',
          options: ['Isolation', 'Atomicity', 'Durability', 'Consistency'],
          correct_option_index: 1,
          explanation: 'Atomicity ensures that all parts of the transaction succeed or the entire transaction is rolled back.',
        },
      ],
      code_verification: {
        language: 'sql',
        starter_code: '-- Wrap debit and credit in an atomic transaction\nBEGIN;\n-- debit account\nUPDATE accounts SET balance = balance - 100 WHERE id = 1;\n-- TODO: commit the transaction',
        required_keywords: ['BEGIN', 'COMMIT'],
        solution_hint: 'Finish the transaction block with COMMIT;',
        sample_solution: 'BEGIN;\nUPDATE accounts SET balance = balance - 100 WHERE id = 1;\nCOMMIT;',
      },
    },
  },
];
