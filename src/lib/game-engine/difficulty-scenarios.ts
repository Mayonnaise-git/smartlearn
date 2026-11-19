import type { GameScenario, GameDifficultyTier, StageConfig } from './types';
import { CANONICAL_TOPICS } from '@/lib/constants';

type Question = { prompt: string; code: string; correct: string; wrongA: string; wrongB: string; explanation: string };
type TopicPack = { objective: string; easy: Question; intermediate: Question; advanced: Question };

// Authored learning checks: each tier changes the problem, not merely its label.
const CONTENT: Record<string, TopicPack> = {
  cp1_variables: {
    objective: 'Choose suitable data types and trace expression values.',
    easy: { prompt: 'Which declaration stores a whole-number count?', code: 'int itemCount = 12;\ndouble price = 19.95;', correct: 'int itemCount = 12;', wrongA: 'int itemCount = "twelve";', wrongB: 'bool itemCount = 12;', explanation: 'An int stores whole numbers. A quoted word is text, while bool stores true or false.' },
    intermediate: { prompt: 'What is the value of total after these statements?', code: 'int price = 7;\nint quantity = 3;\nint total = price * quantity + 2;', correct: '23', wrongA: '27', wrongB: '21', explanation: 'Multiplication is evaluated before addition: 7 × 3 + 2 = 23.' },
    advanced: { prompt: 'Which result is stored in an int after this conversion?', code: 'double average = 17.0 / 4;\nint roundedDown = average;', correct: '4', wrongA: '4.25', wrongB: '5', explanation: 'The double expression is 4.25. Assigning it to int truncates the fractional part.' },
  },
  cp1_conditionals: {
    objective: 'Evaluate conditional expressions and trace the selected branch.',
    easy: { prompt: 'Which branch runs when score is 82?', code: 'if (score >= 75) pass();\nelse retake();', correct: 'pass()', wrongA: 'retake()', wrongB: 'Both branches', explanation: '82 >= 75 is true, so only the if branch runs.' },
    intermediate: { prompt: 'What is the result of the compound condition?', code: 'int age = 20;\nbool hasID = false;\nage >= 18 && hasID', correct: 'false', wrongA: 'true', wrongB: 'The expression cannot be evaluated', explanation: 'AND requires both operands to be true. hasID is false, so the whole expression is false.' },
    advanced: { prompt: 'Which case executes for code 3?', code: 'switch(code) { case 1: A(); break; case 2: B(); break; default: C(); }', correct: 'C()', wrongA: 'A()', wrongB: 'B()', explanation: 'No case matches 3, so the default branch executes.' },
  },
  cp1_loops: {
    objective: 'Trace loop initialization, condition checks, updates, and termination.',
    easy: { prompt: 'How many times does the loop body run?', code: 'for (int i = 0; i < 3; i++) { work(); }', correct: '3 times', wrongA: '2 times', wrongB: '4 times', explanation: 'The body runs for i = 0, 1, and 2. At i = 3 the condition is false.' },
    intermediate: { prompt: 'What is the final value of sum?', code: 'int sum = 0;\nfor (int i = 1; i <= 4; i++) sum += i;', correct: '10', wrongA: '6', wrongB: '4', explanation: 'The loop adds 1 + 2 + 3 + 4, producing 10.' },
    advanced: { prompt: 'How many iterations occur before the loop stops?', code: 'int n = 16;\nwhile (n > 2) n /= 2;', correct: '3', wrongA: '0', wrongB: '6', explanation: 'n changes 16 → 8 → 4 → 2. The condition then fails: three iterations.' },
  },
  cp1_functions: {
    objective: 'Understand function parameters, return values, and scope.',
    easy: { prompt: 'Which function header returns an integer?', code: '___ add(int a, int b) { return a + b; }', correct: 'int add(int a, int b)', wrongA: 'void add(int a, int b)', wrongB: 'bool add(int a, int b)', explanation: 'The return type int matches the integer expression returned by the function.' },
    intermediate: { prompt: 'What is printed after calling change(x)?', code: 'void change(int n) { n = 99; }\nint x = 5; change(x); cout << x;', correct: '5', wrongA: '99', wrongB: '0', explanation: 'Pass-by-value gives the function a copy. Updating n does not change x.' },
    advanced: { prompt: 'What is printed when update receives x by reference?', code: 'void update(int& n) { n += 4; }\nint x = 6; update(x); cout << x;', correct: '10', wrongA: '6', wrongB: '4', explanation: 'The reference parameter aliases x, so adding four updates the original variable.' },
  },
  cp1_arrays: {
    objective: 'Use zero-based indexing and prevent out-of-bounds access.',
    easy: { prompt: 'Which index accesses the first element?', code: 'int scores[4] = {8, 9, 7, 10};', correct: '0', wrongA: '1', wrongB: '4', explanation: 'C++ arrays are zero-indexed; the first element is at index 0.' },
    intermediate: { prompt: 'What value is stored in scores[2]?', code: 'int scores[4] = {8, 9, 7, 10};', correct: '7', wrongA: '9', wrongB: '10', explanation: 'Index 2 is the third element: 7.' },
    advanced: { prompt: 'Which loop safely visits every element of a 5-item array?', code: 'int data[5];', correct: 'for (int i = 0; i < 5; i++)', wrongA: 'for (int i = 0; i <= 5; i++)', wrongB: 'for (int i = 1; i <= 5; i++)', explanation: 'Valid indices are 0 through 4. The condition i < 5 avoids accessing index 5.' },
  },
  ds_pointers: {
    objective: 'Interpret addresses, dereferencing, and pointer safety.',
    easy: { prompt: 'What does *ptr access when ptr points to x?', code: 'int x = 14;\nint* ptr = &x;', correct: 'The value stored in x', wrongA: 'The memory address of ptr', wrongB: 'The variable name x as text', explanation: 'The dereference operator * accesses the value at the address held by ptr.' },
    intermediate: { prompt: 'What value is printed?', code: 'int value = 9; int* p = &value; *p = 12; cout << value;', correct: '12', wrongA: '9', wrongB: 'The address of value', explanation: 'Writing through *p changes the object that p points to.' },
    advanced: { prompt: 'Which check prevents dereferencing a null pointer?', code: 'int* p = getNode();', correct: 'if (p != nullptr) use(*p);', wrongA: 'if (*p == nullptr) use(p);', wrongB: 'delete p; use(*p);', explanation: 'Check the pointer itself before dereferencing it. A null pointer does not refer to a valid object.' },
  },
  ds_linked_lists: {
    objective: 'Trace node links and safely traverse a linked list.',
    easy: { prompt: 'Which field connects a node to the next node in a singly linked list?', code: 'struct Node { int data; Node* next; };', correct: 'next', wrongA: 'data', wrongB: 'head', explanation: 'The next pointer stores the address of the following node.' },
    intermediate: { prompt: 'What ends a standard traversal?', code: 'Node* current = head;\nwhile (current != nullptr) current = current->next;', correct: 'current becomes nullptr', wrongA: 'current->data becomes zero', wrongB: 'head becomes nullptr automatically', explanation: 'Traversal ends when advancing past the final node makes current null.' },
    advanced: { prompt: 'When inserting newNode after current, which order preserves the remaining chain?', code: '// current points to an existing node', correct: 'newNode->next = current->next; current->next = newNode;', wrongA: 'current->next = newNode; newNode->next = current->next;', wrongB: 'head = newNode; current = nullptr;', explanation: 'Save the old successor in newNode->next before linking current to newNode.' },
  },
  ds_stacks_queues: {
    objective: 'Distinguish LIFO stack and FIFO queue operations.',
    easy: { prompt: 'Which item is removed first from a stack?', code: 'push(A); push(B); push(C); pop();', correct: 'C', wrongA: 'A', wrongB: 'B', explanation: 'A stack is last-in, first-out. C was pushed most recently.' },
    intermediate: { prompt: 'Which item leaves a queue first?', code: 'enqueue(A); enqueue(B); enqueue(D); dequeue();', correct: 'A', wrongA: 'D', wrongB: 'B', explanation: 'A queue is first-in, first-out. A entered before B and C.' },
    advanced: { prompt: 'After push(4), push(7), pop(), push(9), what is on top?', code: 'Stack operations execute in order.', correct: '9', wrongA: '4', wrongB: '7', explanation: '7 is popped, leaving 4; then 9 is pushed and becomes the top.' },
  },
  ds_trees: {
    objective: 'Apply binary-search-tree ordering and traversal rules.',
    easy: { prompt: 'In a BST, where are values smaller than a node placed?', code: '        8\n       / \\', correct: 'Left subtree', wrongA: 'Right subtree', wrongB: 'Only at the root', explanation: 'BST ordering places smaller values in the left subtree and larger values in the right subtree.' },
    intermediate: { prompt: 'What is the in-order traversal of this BST?', code: '    8\n   / \\\n  3   10', correct: '3, 8, 10', wrongA: '8, 3, 10', wrongB: '3, 10, 8', explanation: 'In-order visits left subtree, node, then right subtree.' },
    advanced: { prompt: 'Which traversal visits the root before both subtrees?', code: 'Binary tree traversal', correct: 'Pre-order', wrongA: 'Level-order', wrongB: 'In-order', explanation: 'Pre-order follows Root → Left → Right.' },
  },
  ds_sorting_complexity: {
    objective: 'Compare sorting behavior and asymptotic time complexity.',
    easy: { prompt: 'Which complexity grows proportionally with the number of items?', code: 'n items are processed once.', correct: 'O(n)', wrongA: 'O(1)', wrongB: 'O(n²)', explanation: 'A single pass performs work proportional to n.' },
    intermediate: { prompt: 'What is the typical worst-case time complexity of bubble sort?', code: 'Nested comparisons over n items', correct: 'O(n²)', wrongA: 'O(n log n)', wrongB: 'O(1)', explanation: 'Bubble sort makes repeated passes with pairwise comparisons, yielding quadratic worst-case work.' },
    advanced: { prompt: 'Which comparison best describes merge sort versus bubble sort in typical worst-case time?', code: 'n is the input size.', correct: 'Merge O(n log n); Bubble O(n²)', wrongA: 'Merge O(n²); Bubble O(n)', wrongB: 'Both O(1)', explanation: 'Merge sort divides and merges in O(n log n), while bubble sort is O(n²).' },
  },
  dbm_relational: {
    objective: 'Identify entities, primary keys, and foreign-key relationships.',
    easy: { prompt: 'Which column uniquely identifies each student row?', code: 'Students(student_id, full_name, email)', correct: 'student_id as PRIMARY KEY', wrongA: 'full_name as any repeated value', wrongB: 'email with no uniqueness rule', explanation: 'A primary key uniquely identifies each row and cannot be null.' },
    intermediate: { prompt: 'What does a foreign key do?', code: 'Enrollments(student_id) references Students(student_id)', correct: 'Links a row to a key in another table', wrongA: 'Automatically sorts all rows', wrongB: 'Encrypts the referenced column', explanation: 'A foreign key enforces referential integrity between related tables.' },
    advanced: { prompt: 'For one department with many employees, where is the foreign key normally stored?', code: 'Department 1 —— many Employee', correct: 'In Employee, referencing Department', wrongA: 'In Department, storing every employee as one scalar', wrongB: 'In an unrelated table with no relationship', explanation: 'The many-side table stores the foreign key to the one-side parent.' },
  },
  dbm_normalization: {
    objective: 'Recognize normalization goals and remove common data anomalies.',
    easy: { prompt: 'What is a basic 1NF requirement?', code: 'A table contains repeating groups.', correct: 'Each field contains an atomic value', wrongA: 'Every table must have exactly one row', wrongB: 'All columns must contain numbers', explanation: 'First Normal Form requires atomic values and no repeating groups.' },
    intermediate: { prompt: 'A non-key column depends on only part of a composite key. Which issue is present?', code: 'Key = (student_id, course_id); student_name depends only on student_id', correct: 'Partial dependency', wrongA: 'Transitive dependency', wrongB: 'No dependency', explanation: 'A partial dependency occurs when a non-key attribute depends on part of a composite candidate key.' },
    advanced: { prompt: 'Which decomposition addresses a transitive dependency for 3NF?', code: 'student_id → department_id → department_name', correct: 'Move department details to a Department table', wrongA: 'Duplicate department_name in every unrelated table', wrongB: 'Remove all keys', explanation: 'Separating department attributes removes the non-key-to-non-key transitive dependency.' },
  },
  dbm_sql_basics: {
    objective: 'Select appropriate SQL statements for defining and manipulating data.',
    easy: { prompt: 'Which SQL command retrieves rows?', code: 'Students table exists.', correct: 'SELECT', wrongA: 'DROP', wrongB: 'ALTER', explanation: 'SELECT reads data from one or more tables.' },
    intermediate: { prompt: 'Which statement changes the email for student 10?', code: 'Students(student_id, email)', correct: "UPDATE Students SET email='a@b.com' WHERE student_id=10;", wrongA: "DELETE FROM Students WHERE student_id=10;", wrongB: 'CREATE TABLE Students;', explanation: 'UPDATE modifies existing rows; WHERE limits the change to the intended student.' },
    advanced: { prompt: 'Which command removes only rows matching a condition?', code: 'Remove inactive users only.', correct: 'DELETE FROM Users WHERE active = false;', wrongA: 'DROP TABLE Users;', wrongB: 'TRUNCATE TABLE Users;', explanation: 'DELETE with WHERE removes matching rows while preserving the table and other rows.' },
  },
  dbm_sql_joins: {
    objective: 'Choose joins and grouping operations to combine related records.',
    easy: { prompt: 'Which join returns rows with matching keys in both tables?', code: 'Students JOIN Enrollments', correct: 'INNER JOIN', wrongA: 'CROSS JOIN', wrongB: 'LEFT JOIN with no condition', explanation: 'INNER JOIN returns rows satisfying the join condition in both tables.' },
    intermediate: { prompt: 'Which join keeps every student even if they have no enrollment?', code: 'Students LEFT JOIN Enrollments', correct: 'LEFT JOIN', wrongA: 'INNER JOIN', wrongB: 'CROSS JOIN', explanation: 'LEFT JOIN preserves all rows from the left table and fills unmatched right columns with NULL.' },
    advanced: { prompt: 'Which clause filters grouped results after COUNT(*) is calculated?', code: 'SELECT course_id, COUNT(*) FROM Enrollments GROUP BY course_id ...', correct: 'HAVING COUNT(*) > 10', wrongA: 'WHERE COUNT(*) > 10', wrongB: 'ORDER BY COUNT(*) > 10', explanation: 'HAVING filters groups after aggregation; WHERE filters rows before grouping.' },
  },
  dbm_transactions: {
    objective: 'Apply ACID principles and transaction control appropriately.',
    easy: { prompt: "Which command makes a transaction's changes permanent?", code: 'BEGIN; UPDATE Accounts ...;', correct: 'COMMIT', wrongA: 'ROLLBACK', wrongB: 'SELECT', explanation: 'COMMIT successfully ends the transaction and makes its changes durable.' },
    intermediate: { prompt: 'Which ACID property means all transaction steps succeed or none do?', code: 'Transfer money between two accounts.', correct: 'Atomicity', wrongA: 'Consistency', wrongB: 'Isolation', explanation: 'Atomicity treats a transaction as an all-or-nothing unit.' },
    advanced: { prompt: 'Which index structure is commonly used to support efficient range queries?', code: 'Database index for ordered keys', correct: 'B-tree / B+ tree', wrongA: 'Unordered linked list only', wrongB: 'Plain text log file', explanation: 'B-tree family indexes keep keys ordered and support efficient lookup and range traversal.' },
  },
};


// Additional independently authored, topic-specific encounters. These are
// complete questions (prompt, code, correct answer, distractors, explanation),
// not cosmetic rewrites of the original three examples.
const QUESTION_BANK_EXTRAS: Record<string, Question[]> = {
  cp1_variables: [
    {"prompt": "Which value is stored in count after the update?", "code": "int count = 6;\ncount += 4;", "correct": "10", "wrongA": "24", "wrongB": "64", "explanation": "The compound assignment adds four to the original value six."},
    {"prompt": "Which declaration can store 3.75 without truncating it?", "code": "// choose a type for measurement\n___ distance = 3.75;", "correct": "double distance = 3.75;", "wrongA": "int distance = 3.75;", "wrongB": "bool distance = 3.75;", "explanation": "double stores fractional numeric values."},
    {"prompt": "What is the value of result?", "code": "int a = 9;\nint b = 2;\nint result = a % b;", "correct": "1", "wrongA": "4", "wrongB": "0", "explanation": "The modulo operator returns the remainder after division."},
    {"prompt": "Which variable changes when this statement runs?", "code": "int lives = 3;\nint bonus = 2;\nlives = bonus;", "correct": "lives becomes 2", "wrongA": "bonus becomes 3", "wrongB": "both become 5", "explanation": "The assignment copies bonus into lives."},
    {"prompt": "What is printed by this expression?", "code": "int x = 5;\nint y = 8;\ncout << (x + y) * 2;", "correct": "26", "wrongA": "21", "wrongB": "18", "explanation": "Parentheses add five and eight first, then multiply by two."},
    {"prompt": "Which declaration is appropriate for a true/false login flag?", "code": "___ isLoggedIn = true;", "correct": "bool isLoggedIn = true;", "wrongA": "string isLoggedIn = true;", "wrongB": "double isLoggedIn = true;", "explanation": "A boolean represents a logical true or false value."},
    {"prompt": "What value does average hold?", "code": "double total = 15;\nint items = 4;\ndouble average = total / items;", "correct": "3.75", "wrongA": "3", "wrongB": "4", "explanation": "Because total is double, the division preserves the fractional result."}
  ],
  cp1_conditionals: [
    {"prompt": "Which message is selected when temperature is 31?", "code": "if (temperature > 30) cout << \"Hot\";\nelse cout << \"Cool\";", "correct": "Hot", "wrongA": "Cool", "wrongB": "Both messages", "explanation": "31 is greater than 30, so the if branch executes."},
    {"prompt": "What is the value of eligible?", "code": "int age = 17;\nbool consent = true;\nbool eligible = age >= 18 && consent;", "correct": "false", "wrongA": "true", "wrongB": "1", "explanation": "The AND expression is false because age >= 18 is false."},
    {"prompt": "Which branch runs when mark is exactly 75?", "code": "if (mark > 75) pass();\nelse retake();", "correct": "retake()", "wrongA": "pass()", "wrongB": "Neither branch", "explanation": "The condition uses >, not >=, so 75 does not satisfy it."},
    {"prompt": "What does this condition evaluate to?", "code": "int x = 4;\n(x < 2 || x == 4)", "correct": "true", "wrongA": "false", "wrongB": "invalid", "explanation": "The second comparison is true, so OR evaluates to true."},
    {"prompt": "Which value is printed for level = 2?", "code": "if (level == 1) cout << \"A\";\nelse if (level == 2) cout << \"B\";\nelse cout << \"C\";", "correct": "B", "wrongA": "A", "wrongB": "C", "explanation": "The second condition matches level two."},
    {"prompt": "Which operator checks that two values are not equal?", "code": "if (pin ___ savedPin) deny();", "correct": "!=", "wrongA": "=", "wrongB": "==", "explanation": "The != operator tests inequality; = assigns and == tests equality."},
    {"prompt": "What is printed when x is 12?", "code": "if (x >= 10 && x <= 15) cout << \"Inside\";\nelse cout << \"Outside\";", "correct": "Inside", "wrongA": "Outside", "wrongB": "Nothing", "explanation": "12 satisfies both inclusive bounds."}
  ],
  cp1_loops: [
    {"prompt": "How many values are printed by this loop?", "code": "for (int i = 2; i <= 6; i += 2) cout << i;", "correct": "3", "wrongA": "2", "wrongB": "4", "explanation": "The loop visits 2, 4, and 6."},
    {"prompt": "What is the final value of n?", "code": "int n = 5;\nwhile (n < 40) n *= 2;", "correct": "40", "wrongA": "20", "wrongB": "80", "explanation": "The values are 5, 10, 20, then 40; the condition stops."},
    {"prompt": "How many times does the body execute?", "code": "for (int i = 5; i > 1; i--) work();", "correct": "4", "wrongA": "5", "wrongB": "3", "explanation": "The loop runs for i values 5, 4, 3, and 2."},
    {"prompt": "What is the final sum?", "code": "int sum = 0;\nfor (int i = 2; i <= 6; i += 2) sum += i;", "correct": "12", "wrongA": "10", "wrongB": "14", "explanation": "The loop adds 2 + 4 + 6."},
    {"prompt": "Which loop condition keeps running while input is not zero?", "code": "int input = read();\nwhile (___) input = read();", "correct": "input != 0", "wrongA": "input == 0", "wrongB": "input < 0", "explanation": "The loop repeats as long as the sentinel value zero has not been entered."},
    {"prompt": "How many iterations occur?", "code": "int k = 1;\ndo { k *= 3; } while (k < 10);", "correct": "3", "wrongA": "5", "wrongB": "1", "explanation": "The do-while body runs: k becomes 3, 9, then 27 before the condition fails."},
    {"prompt": "What is printed?", "code": "for (int i = 1; i <= 3; i++) cout << i * i << \" \";", "correct": "1 4 9", "wrongA": "1 2 3", "wrongB": "2 4 6", "explanation": "Each iteration prints the square of 1, 2, and 3."}
  ],
  cp1_functions: [
    {"prompt": "Which call passes 4 and 7 to the add function?", "code": "int add(int a, int b) { return a + b; }", "correct": "add(4, 7)", "wrongA": "add[4, 7]", "wrongB": "add = 4 + 7", "explanation": "A function call uses parentheses with arguments separated by commas."},
    {"prompt": "What value is returned?", "code": "int doubleIt(int n) { return n * 2; }\ndoubleIt(6);", "correct": "12", "wrongA": "8", "wrongB": "6", "explanation": "The function multiplies its argument by two."},
    {"prompt": "Which keyword sends a value back to the caller?", "code": "int getScore() { ___ 95; }", "correct": "return", "wrongA": "break", "wrongB": "continue", "explanation": "return provides the function result to its caller."},
    {"prompt": "What is printed?", "code": "int x = 3;\nvoid update(int& n) { n += 5; }\nupdate(x); cout << x;", "correct": "8", "wrongA": "3", "wrongB": "5", "explanation": "A reference parameter updates the original variable."},
    {"prompt": "How many parameters does this function accept?", "code": "void report(string name, int score, bool passed);", "correct": "3", "wrongA": "2", "wrongB": "4", "explanation": "The function header lists three parameters."},
    {"prompt": "What is the result of calling multiply(3, 4)?", "code": "int multiply(int x, int y) { return x * y; }", "correct": "12", "wrongA": "7", "wrongB": "1", "explanation": "The function returns the product of its two arguments."},
    {"prompt": "Which function signature correctly returns no value?", "code": "___ displayMenu() { cout << \"Menu\"; }", "correct": "void displayMenu()", "wrongA": "int displayMenu()", "wrongB": "bool displayMenu()", "explanation": "void indicates that the function does not return a value."}
  ],
  cp1_arrays: [
    {"prompt": "What value is stored at index 1?", "code": "int points[4] = {11, 14, 18, 20};", "correct": "14", "wrongA": "11", "wrongB": "18", "explanation": "Index one refers to the second array element."},
    {"prompt": "How many elements can this array hold?", "code": "char grades[6];", "correct": "8", "wrongA": "6", "wrongB": "7", "explanation": "The declared array size is six elements."},
    {"prompt": "Which index accesses the last element?", "code": "int data[7];", "correct": "6", "wrongA": "7", "wrongB": "5", "explanation": "For an array of seven elements, valid indices run from zero to six."},
    {"prompt": "What is the value of values[3]?", "code": "int values[] = {2, 4, 6, 8, 10};", "correct": "8", "wrongA": "6", "wrongB": "10", "explanation": "Index three selects the fourth element."},
    {"prompt": "Which loop visits all four elements safely?", "code": "int marks[4] = {70, 80, 90, 100};", "correct": "for (int i = 0; i < 4; i++)", "wrongA": "for (int i = 0; i <= 4; i++)", "wrongB": "for (int i = 1; i <= 4; i++)", "explanation": "The valid indices are zero through three."},
    {"prompt": "What is the sum of the first and last elements?", "code": "int a[4] = {3, 5, 7, 9};", "correct": "12", "wrongA": "10", "wrongB": "14", "explanation": "The first element is three and the last is nine."},
    {"prompt": "After this update, what is a[2]?", "code": "int a[4] = {1, 3, 5, 7};\na[2] = a[0] + a[1];", "correct": "4", "wrongA": "5", "wrongB": "3", "explanation": "The assignment stores 1 + 3 at index two."}
  ],
  ds_pointers: [
    {"prompt": "Which expression obtains the address of variable score?", "code": "int score = 88;\nint* ptr = ___;", "correct": "&score", "wrongA": "*score", "wrongB": "score&", "explanation": "The address-of operator & obtains a variable's memory address."},
    {"prompt": "What value is printed?", "code": "int n = 21;\nint* p = &n;\ncout << *p;", "correct": "21", "wrongA": "The address of n", "wrongB": "0", "explanation": "Dereferencing p reads the value stored in n."},
    {"prompt": "Which declaration creates a pointer to an integer?", "code": "___ p = nullptr;", "correct": "int* p", "wrongA": "int p*", "wrongB": "pointer<int> p", "explanation": "The asterisk in the declaration marks p as an integer pointer."},
    {"prompt": "What does p contain after this assignment?", "code": "int x = 5;\nint* p = &x;", "correct": "The address of x", "wrongA": "The value 5 directly", "wrongB": "A null address", "explanation": "Assigning &x stores x's memory address in p."},
    {"prompt": "Which statement changes x through pointer p?", "code": "int x = 10;\nint* p = &x;", "correct": "*p = 14;", "wrongA": "p = 14;", "wrongB": "&p = 14;", "explanation": "Dereferencing p on the left side writes to the pointed-to integer."},
    {"prompt": "What should be checked before dereferencing a pointer that may be empty?", "code": "int* node = findNode();", "correct": "node != nullptr", "wrongA": "*node != nullptr", "wrongB": "node == 0.5", "explanation": "A null check must happen before accessing the pointed-to object."},
    {"prompt": "After *p = 30, what is x?", "code": "int x = 12;\nint* p = &x;\n*p = 30;", "correct": "30", "wrongA": "12", "wrongB": "The address of x", "explanation": "Writing through the pointer updates the original variable."}
  ],
  ds_linked_lists: [
    {"prompt": "Which pointer normally identifies the first node?", "code": "Node* head = firstNode;", "correct": "head", "wrongA": "tail", "wrongB": "next", "explanation": "head stores the address of the first node."},
    {"prompt": "What does next = nullptr indicate for a node?", "code": "last->next = nullptr;", "correct": "There is no following node", "wrongA": "The node contains no data", "wrongB": "The list has two heads", "explanation": "A null next pointer marks the end of a singly linked list."},
    {"prompt": "Which operation moves traversal to the next node?", "code": "Node* current = head;", "correct": "current = current->next;", "wrongA": "current = current->data;", "wrongB": "head = nullptr;", "explanation": "Following the next pointer advances to the successor node."},
    {"prompt": "How many nodes are linked here?", "code": "A->next = B;\nB->next = C;\nC->next = nullptr;", "correct": "3", "wrongA": "2", "wrongB": "4", "explanation": "The chain contains nodes A, B, and C."},
    {"prompt": "Which condition safely continues a traversal?", "code": "Node* current = head;", "correct": "while (current != nullptr)", "wrongA": "while (*current != nullptr)", "wrongB": "while (head->next == head)", "explanation": "The current pointer itself should be checked before accessing a node."},
    {"prompt": "After deleting the first node, what should head point to?", "code": "Node* oldHead = head;\nhead = head->next;\ndelete oldHead;", "correct": "The former second node", "wrongA": "The deleted node", "wrongB": "Always nullptr", "explanation": "The former second node becomes the new first node."},
    {"prompt": "Which link must be updated to insert newNode after current?", "code": "// current is a valid node", "correct": "current->next = newNode;", "wrongA": "head = nullptr;", "wrongB": "newNode->data = current->next;", "explanation": "The current node's next pointer must reference the inserted node after its successor is saved."}
  ],
  ds_stacks_queues: [
    {"prompt": "Which operation adds an item to the top of a stack?", "code": "Stack<int> s;", "correct": "push()", "wrongA": "dequeue()", "wrongB": "front()", "explanation": "push inserts a new item at the top of a stack."},
    {"prompt": "What is removed first after enqueue(4), enqueue(8), enqueue(12)?", "code": "Queue order: 4, 8, 12", "correct": "4", "wrongA": "12", "wrongB": "8", "explanation": "A queue follows FIFO, so the earliest item leaves first."},
    {"prompt": "What is the top after push(2), push(5), pop()?", "code": "Stack operations in order", "correct": "2", "wrongA": "5", "wrongB": "No item", "explanation": "The pop removes five, leaving two on top."},
    {"prompt": "Which structure is best for processing print jobs in arrival order?", "code": "Jobs should be handled first-come, first-served.", "correct": "Queue", "wrongA": "Stack", "wrongB": "Binary tree", "explanation": "A queue preserves arrival order using FIFO."},
    {"prompt": "What does peek() usually do on a stack?", "code": "Stack contains 7, 9", "correct": "Reads the top without removing it", "wrongA": "Removes the bottom item", "wrongB": "Sorts all values", "explanation": "peek observes the top element without changing the stack."},
    {"prompt": "After enqueue(A), enqueue(B), dequeue(), enqueue(C), what leaves next?", "code": "Queue operations in sequence", "correct": "B", "wrongA": "C", "wrongB": "D", "explanation": "A is removed first, leaving B before C."},
    {"prompt": "Which structure is appropriate for an undo history?", "code": "Most recent action is undone first.", "correct": "Stack", "wrongA": "Queue", "wrongB": "Unsorted array only", "explanation": "Undo commonly uses LIFO so the latest action is reversed first."}
  ],
  ds_trees: [
    {"prompt": "In a binary tree, how many children can one node have at most?", "code": "Binary tree node", "correct": "2", "wrongA": "1", "wrongB": "3", "explanation": "A binary tree node has at most a left and a right child."},
    {"prompt": "What is the root of this tree?", "code": "    M\n   / \\\n  J   R", "correct": "M", "wrongA": "J", "wrongB": "R", "explanation": "The root is the topmost node."},
    {"prompt": "What is the in-order traversal?", "code": "    6\n   / \\\n  2   9", "correct": "2, 6, 9", "wrongA": "6, 2, 9", "wrongB": "9, 6, 2", "explanation": "In-order visits left subtree, root, then right subtree."},
    {"prompt": "Which traversal visits Left, Right, then Root?", "code": "Binary tree traversal", "correct": "Post-order", "wrongA": "Pre-order", "wrongB": "In-order", "explanation": "Post-order follows Left → Right → Root."},
    {"prompt": "In a BST, where should value 14 go relative to node 18?", "code": "Insert 14 into a BST at node 18.", "correct": "Left subtree", "wrongA": "Right subtree", "wrongB": "It must become the root", "explanation": "Smaller values are placed in the left subtree."},
    {"prompt": "Which traversal of a BST produces sorted values?", "code": "Binary search tree", "correct": "In-order", "wrongA": "Breadth-first", "wrongB": "Reverse in-order", "explanation": "In-order traversal visits keys in ascending order in a standard BST."},
    {"prompt": "What is the height impact of adding a new deepest leaf?", "code": "A leaf is added below the current deepest level.", "correct": "The tree height may increase by one", "wrongA": "The root is deleted", "wrongB": "Every node becomes a leaf", "explanation": "Adding a node below the deepest level increases the tree's height."}
  ],
  ds_sorting_complexity: [
    {"prompt": "Which sorting algorithm repeatedly swaps adjacent out-of-order values?", "code": "Sort [5, 2, 4] by comparing neighbors.", "correct": "Bubble sort", "wrongA": "Binary search", "wrongB": "Merge sort only", "explanation": "Bubble sort compares neighboring elements and swaps them when needed."},
    {"prompt": "What is the best-case time of linear search when the first item matches?", "code": "Search the first position in an unsorted list.", "correct": "O(1)", "wrongA": "O(n²)", "wrongB": "O(log n)", "explanation": "Only one comparison is needed when the first item matches."},
    {"prompt": "Which algorithm repeatedly selects the smallest remaining item?", "code": "Sorting method", "correct": "Selection sort", "wrongA": "Quick search", "wrongB": "Breadth-first search", "explanation": "Selection sort selects the next smallest item for each position."},
    {"prompt": "What is the worst-case time complexity of linear search?", "code": "Search for a missing value in n unsorted items.", "correct": "O(n)", "wrongA": "O(n log n)", "wrongB": "O(1)", "explanation": "A missing target may require checking every item."},
    {"prompt": "Which sorting algorithm divides data and merges sorted halves?", "code": "Sorting method", "correct": "Merge sort", "wrongA": "Bubble sort", "wrongB": "Selection sort", "explanation": "Merge sort uses divide-and-conquer and combines sorted subarrays."},
    {"prompt": "What is the time complexity of binary search on sorted data?", "code": "Search by repeatedly halving the range.", "correct": "O(log n)", "wrongA": "O(n)", "wrongB": "O(n²)", "explanation": "Each comparison halves the remaining search interval."},
    {"prompt": "Which statement about O(n log n) is generally true compared with O(n²) for large n?", "code": "Compare algorithm growth as n increases.", "correct": "It grows more slowly", "wrongA": "It grows faster", "wrongB": "They are always identical", "explanation": "n log n grows more slowly than n squared for sufficiently large inputs."}
  ],
  dbm_relational: [
    {"prompt": "Which key can connect an enrollment row to its student row?", "code": "Students(student_id)\nEnrollments(student_id, course_id)", "correct": "Enrollments.student_id as a foreign key", "wrongA": "Enrollments.course_id as the student key", "wrongB": "Students.full_name as a foreign key", "explanation": "The enrollment student_id references the primary key in Students."},
    {"prompt": "What does a primary key guarantee?", "code": "A table has a primary key column.", "correct": "Unique, non-null row identification", "wrongA": "Automatic encryption", "wrongB": "Rows are always sorted", "explanation": "A primary key uniquely identifies each row and cannot be null."},
    {"prompt": "Which relationship describes one student with many enrollments?", "code": "Student → Enrollment", "correct": "One-to-many", "wrongA": "Many-to-many only", "wrongB": "One-to-one only", "explanation": "One student can be referenced by multiple enrollment records."},
    {"prompt": "Which column is the best candidate key for a student table?", "code": "Students(student_id, full_name, section)", "correct": "student_id", "wrongA": "full_name", "wrongB": "section", "explanation": "A stable unique identifier is the best primary-key candidate."},
    {"prompt": "What prevents an enrollment from referencing a nonexistent student?", "code": "Enrollments.student_id references Students.student_id", "correct": "Foreign key constraint", "wrongA": "ORDER BY clause", "wrongB": "CHECK on course title", "explanation": "A foreign key enforces referential integrity."},
    {"prompt": "Where is the foreign key normally placed in a one-to-many relationship?", "code": "Department 1 —— many Employee", "correct": "On the many side, Employee", "wrongA": "Only in Department", "wrongB": "In both tables as duplicate lists", "explanation": "The many-side table stores the reference to the one-side row."},
    {"prompt": "Which key uniquely identifies a row while another key points to it from a related table?", "code": "Relational database design", "correct": "Primary key", "wrongA": "Foreign key", "wrongB": "Composite display label", "explanation": "The primary key identifies its own row; related tables reference it."}
  ],
  dbm_normalization: [
    {"prompt": "Which design violates atomic values in 1NF?", "code": "Student(id, phone_numbers) where one cell stores '111, 222'", "correct": "A cell containing multiple phone numbers", "wrongA": "One phone number per row", "wrongB": "A separate StudentPhone table", "explanation": "A single cell should hold one atomic value, not a list."},
    {"prompt": "What problem can repeated customer address data cause?", "code": "The same address is copied into many order rows.", "correct": "Update anomaly", "wrongA": "Index seek", "wrongB": "Referential integrity", "explanation": "Repeated facts can become inconsistent when only some copies are updated."},
    {"prompt": "Which normal form removes partial dependency on part of a composite key?", "code": "Composite key (student_id, course_id)", "correct": "2NF", "wrongA": "1NF", "wrongB": "5NF", "explanation": "Second Normal Form addresses partial dependencies on a composite key."},
    {"prompt": "A non-key attribute depends on another non-key attribute. What is this?", "code": "A → B → C, where A is the key", "correct": "Transitive dependency", "wrongA": "Atomic value", "wrongB": "Candidate key", "explanation": "A non-key attribute depending on another non-key attribute is transitive dependency."},
    {"prompt": "Which change helps remove repeating groups?", "code": "Store several subject codes in one column.", "correct": "Create a related row for each subject", "wrongA": "Add more comma-separated values", "wrongB": "Duplicate the student table", "explanation": "A separate related row stores each subject value atomically."},
    {"prompt": "Which normal form requires 1NF and no partial dependency of non-key attributes?", "code": "Relational normalization", "correct": "2NF", "wrongA": "3NF", "wrongB": "BCNF only", "explanation": "2NF builds on 1NF and removes partial dependencies."},
    {"prompt": "Why split Department details into a Department table?", "code": "Many employees share one department name and address.", "correct": "To reduce duplicated facts and update anomalies", "wrongA": "To remove all foreign keys", "wrongB": "To store multiple values in one cell", "explanation": "A separate department entity stores shared facts once."}
  ],
  dbm_sql_basics: [
    {"prompt": "Which clause filters rows before grouping?", "code": "SELECT * FROM Students ___ year_level = 4;", "correct": "WHERE", "wrongA": "HAVING", "wrongB": "ORDER BY", "explanation": "WHERE filters individual rows before aggregation."},
    {"prompt": "Which command adds a new row to Students?", "code": "Students(student_id, full_name)", "correct": "INSERT INTO Students VALUES (1, 'Ana');", "wrongA": "UPDATE Students SET ...;", "wrongB": "ALTER TABLE Students;", "explanation": "INSERT adds a new record to a table."},
    {"prompt": "Which statement sorts names alphabetically?", "code": "SELECT * FROM Students", "correct": "ORDER BY full_name ASC", "wrongA": "GROUP BY full_name", "wrongB": "WHERE full_name ASC", "explanation": "ORDER BY controls result ordering; ASC is ascending."},
    {"prompt": "Which SQL clause limits results to active accounts?", "code": "SELECT * FROM Accounts ___ status = 'active';", "correct": "WHERE", "wrongA": "VALUES", "wrongB": "JOIN", "explanation": "WHERE applies a condition to returned rows."},
    {"prompt": "Which command changes an existing student's section?", "code": "Students(student_id, section)", "correct": "UPDATE Students SET section='4A' WHERE student_id=7;", "wrongA": "INSERT Students section='4A';", "wrongB": "CREATE Students SET section='4A';", "explanation": "UPDATE modifies existing rows and WHERE identifies the intended student."},
    {"prompt": "Which aggregate returns the number of rows?", "code": "SELECT ___(*) FROM Enrollments;", "correct": "COUNT", "wrongA": "SUM", "wrongB": "AVG", "explanation": "COUNT(*) counts rows in the result set."},
    {"prompt": "Which command permanently removes a table definition?", "code": "Remove the table structure itself.", "correct": "DROP TABLE Students;", "wrongA": "DELETE FROM Students;", "wrongB": "UPDATE Students;", "explanation": "DROP TABLE removes the table object, unlike DELETE which removes rows."}
  ],
  dbm_sql_joins: [
    {"prompt": "Which join keeps every row from the left table?", "code": "Students LEFT JOIN Enrollments ON ...", "correct": "LEFT JOIN", "wrongA": "FULL OUTER JOIN", "wrongB": "RIGHT JOIN", "explanation": "LEFT JOIN preserves all left-table rows, including unmatched ones."},
    {"prompt": "Which join pairs every row from the first table with every row from the second?", "code": "Combine all possible row pairs.", "correct": "CROSS JOIN", "wrongA": "NATURAL JOIN", "wrongB": "INNER JOIN", "explanation": "CROSS JOIN produces a Cartesian product."},
    {"prompt": "What does COUNT(*) calculate after GROUP BY course_id?", "code": "Count enrollment rows per course.", "correct": "Rows in each course group", "wrongA": "Distinct course names only", "wrongB": "The largest course_id", "explanation": "COUNT(*) counts rows within each group."},
    {"prompt": "Which clause connects rows using matching student IDs?", "code": "Students s ___ Enrollments e ON s.id=e.student_id", "correct": "JOIN", "wrongA": "ORDER BY", "wrongB": "LIMIT", "explanation": "JOIN combines related rows based on a matching condition."},
    {"prompt": "Which join returns only records with a match in both tables?", "code": "Students and Enrollments", "correct": "INNER JOIN", "wrongA": "LEFT JOIN", "wrongB": "FULL OUTER JOIN", "explanation": "INNER JOIN returns only matching rows from both sides."},
    {"prompt": "Which clause filters groups with more than five enrollments?", "code": "GROUP BY course_id", "correct": "HAVING COUNT(*) > 5", "wrongA": "WHERE COUNT(*) > 5", "wrongB": "ORDER BY COUNT(*) > 5", "explanation": "HAVING filters grouped results after aggregation."},
    {"prompt": "Why can joining two tables on an incorrect key produce extra rows?", "code": "The join condition matches unrelated or multiple records.", "correct": "It creates unintended row combinations", "wrongA": "It automatically removes duplicates", "wrongB": "It converts INNER JOIN to DELETE", "explanation": "Incorrect join keys can match multiple unrelated rows and multiply results."}
  ],
  dbm_transactions: [
    {"prompt": "Which ACID property ensures committed data survives a system restart?", "code": "Database transaction durability", "correct": "Durability", "wrongA": "Atomicity", "wrongB": "Isolation", "explanation": "Durability means committed changes persist despite failures."},
    {"prompt": "Which command reverses uncommitted transaction changes?", "code": "Transaction control", "correct": "ROLLBACK", "wrongA": "COMMIT", "wrongB": "GRANT", "explanation": "ROLLBACK cancels the current transaction's uncommitted changes."},
    {"prompt": "Which ACID property prevents concurrent transactions from interfering improperly?", "code": "Concurrent database operations", "correct": "Isolation", "wrongA": "Consistency", "wrongB": "Durability", "explanation": "Isolation controls how concurrent transactions interact."},
    {"prompt": "What does COMMIT do?", "code": "A transaction has completed successfully.", "correct": "Makes transaction changes permanent", "wrongA": "Consistency", "wrongB": "Durability", "explanation": "COMMIT finalizes the transaction."},
    {"prompt": "Which ACID property means all transaction steps succeed or none do?", "code": "Bank transfer debits one account and credits another.", "correct": "Atomicity", "wrongA": "Consistency", "wrongB": "Durability", "explanation": "Atomicity treats the transaction as one indivisible unit."},
    {"prompt": "Why use ROLLBACK after a failed transfer?", "code": "The debit succeeded but the credit failed.", "correct": "To undo the incomplete transaction", "wrongA": "To permanently save the debit", "wrongB": "To create another account", "explanation": "Rollback restores the state before the uncommitted transaction."},
    {"prompt": "Which sequence correctly finalizes a successful transaction?", "code": "Database transaction lifecycle", "correct": "BEGIN; statements; COMMIT;", "wrongA": "COMMIT; BEGIN; ROLLBACK;", "wrongB": "DROP; SELECT; BEGIN;", "explanation": "A transaction begins, executes its operations, and commits when all succeed."}
  ],
};

const TIER: Record<GameDifficultyTier, { label: string; suffix: string; hint: string; tierIndex: number }> = {
  easy: { label: 'Guided Path', suffix: 'Difficult · Easy gameplay', hint: 'Guided encounter with extra explanation', tierIndex: 0 },
  intermediate: { label: 'Practice Path', suffix: 'Need Practice · Intermediate gameplay', hint: 'Independent practice with moderate complexity', tierIndex: 1 },
  advanced: { label: 'Mastery Path', suffix: 'Confident · Advanced gameplay', hint: 'Mastery challenge with minimal guidance', tierIndex: 2 },
};

const ENCOUNTERS_PER_TIER: Record<GameDifficultyTier, number> = {
  easy: 5,
  intermediate: 8,
  advanced: 10,
};

/**
 * Each realm is a sequence of encounters driven by the same registered
 * path-selection mechanic. The topic pack supplies authored question
 * archetypes; encounters rotate through the tier's topic-specific examples
 * and receive unique IDs, stage numbers, narratives, and map layouts.
 */
function makeStage(
  topicId: string,
  tier: GameDifficultyTier,
  question: Question,
  stageNumber: number,
  questionVariant: number,
): StageConfig {
  const meta = TIER[tier];
  const id = `encounter-${stageNumber}`;
  const correctFirst = stageNumber % 2 === 1;
  const answerOptions = [
    { id: `${topicId}-${tier}-${stageNumber}-correct`, label: question.correct, codeAction: 'choose_correct_route', isCorrect: true, destinationNode: `unlocked_route_${stageNumber}`, outcomeFeedback: 'Correct. The route opens and the learning objective is demonstrated.', explanation: question.explanation },
    { id: `${topicId}-${tier}-${stageNumber}-wrong-a`, label: question.wrongA, codeAction: 'choose_alternate_route_a', isCorrect: false, destinationNode: `blocked_route_a_${stageNumber}`, outcomeFeedback: 'That choice does not satisfy the challenge. Review the explanation and try again.', explanation: question.explanation },
    { id: `${topicId}-${tier}-${stageNumber}-wrong-b`, label: question.wrongB, codeAction: 'choose_alternate_route_b', isCorrect: false, destinationNode: `blocked_route_b_${stageNumber}`, outcomeFeedback: 'That choice does not satisfy the challenge. Review the explanation and try again.', explanation: question.explanation },
  ];
  const options = correctFirst ? answerOptions : [answerOptions[1], answerOptions[0], answerOptions[2]];
  const topicLabel = topicId.replace(/_/g, ' ');
  return {
    id,
    stageNumber,
    title: `Encounter ${stageNumber}: ${question.prompt}`,
    storyNarrative: `${meta.hint}. Challenge ${stageNumber} of ${ENCOUNTERS_PER_TIER[tier]} in the ${topicLabel} realm. Study the example and choose the route that meets the objective.`,
    learningObjective: question.prompt,
    codeSnippet: { language: topicId.startsWith('dbm_') ? 'sql' : 'cpp', code: question.code },
    liveState: { topicId, tier, encounter: stageNumber, questionVariant },
    environment: { type: 'path_selection', config: {
      envType: 'crossroads',
      sceneDescription: `${meta.label} challenge ${stageNumber} for ${topicLabel}.`,
      obstacleName: `${meta.label} Gate ${stageNumber}`,
      activeBarrier: true,
      options,
    } },
  };
}

export function buildDifficultyScenarios(): GameScenario[] {
  return CANONICAL_TOPICS.flatMap((topic) => {
    const pack = CONTENT[topic.id];
    if (!pack) return [];
    const tiers: GameDifficultyTier[] = ['easy', 'intermediate', 'advanced'];
    return tiers.map((tier) => {
      const meta = TIER[tier];
      const extraQuestions = QUESTION_BANK_EXTRAS[topic.id];
      if (!extraQuestions || extraQuestions.length !== 7) {
        throw new Error(`Question bank for ${topic.id} must contain seven additional authored questions.`);
      }
      // Ten distinct questions are authored for every topic. The first five
      // form the guided realm, the middle eight form the practice realm, and
      // the full ten form the mastery realm. Each stage gets its own complete
      // answer set and explanation.
      const questionBank: Question[] = [
        pack.easy,
        ...extraQuestions.slice(0, 4),
        pack.intermediate,
        ...extraQuestions.slice(4, 6),
        pack.advanced,
        extraQuestions[6],
      ];
      const scenarioId = `${topic.id}__${tier}`;
      const encounterCount = ENCOUNTERS_PER_TIER[tier];
      const tierQuestions: Record<GameDifficultyTier, Question[]> = {
        easy: questionBank.slice(0, 5),
        intermediate: [
          ...questionBank.slice(5, 10),
          ...questionBank.slice(2, 5),
        ],
        // Confident learners encounter the most demanding authored items first.
        advanced: [...questionBank].reverse(),
      };
      const selectedQuestions = tierQuestions[tier];
      if (selectedQuestions.length !== encounterCount) {
        throw new Error(`Question bank for ${scenarioId} has ${selectedQuestions.length} questions; expected ${encounterCount}.`);
      }
      const stages = selectedQuestions.map((question, index) =>
        makeStage(topic.id, tier, question, index + 1, index + 1)
      );
      return {
        id: scenarioId, difficultyTier: tier, topicId: topic.id,
        subjectCode: topic.subject_code as 'CP1' | 'DS' | 'DBM',
        title: topic.name, realmName: `${topic.realm_title} · ${meta.label}`,
        conceptType: topic.subject_code === 'DBM' ? 'database' : topic.id.includes('loop') ? 'loop' : topic.id.includes('array') ? 'array' : topic.id.includes('function') ? 'function' : topic.subject_code === 'DS' ? 'data_structure' : topic.id.includes('condition') ? 'conditional' : 'sequential',
        conceptBadge: meta.suffix, mechanicLabel: 'Reusable Path Selection',
        introStory: `${topic.description} This ${meta.label.toLowerCase()} adventure uses the shared path-selection mechanic with a tier-specific challenge.`,
        learningObjective: pack.objective,
        relicReward: { id: `relic_${topic.id}_${tier}`, name: `${topic.realm_title} ${meta.label} Relic`, icon: '🏅', description: `Awarded for completing the ${meta.label.toLowerCase()} encounter.` },
        stages,
      } satisfies GameScenario;
    });
  });
}
