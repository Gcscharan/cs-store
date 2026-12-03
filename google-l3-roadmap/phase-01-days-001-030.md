# Phase 1 — Days 1–30

**Month 1 focus:** Java fundamentals (A1–A9: setup → OOP → exceptions) + light DSA revision warmups (arrays/strings/hashing). Difficulty: 90% Easy / 10% Medium.

> Sample below covers Days 1–7 (first week + first weekend). Days 8–30 continue the same format once this is approved.

---

### Day 1 — Tue 07 Jul 2026 | Week 1 | Month 1
**Outside Office (3h)**
- **Java (A1):**
  - Install JDK 21, verify `java -version` and `javac -version`
  - Set up IntelliJ IDEA Community, create first project
  - Write, compile, run `HelloWorld`; understand `public static void main(String[] args)`
  - Read: what the JVM / JRE / JDK are (one-paragraph mental model)
- **Practice (LeetCode):**
  - [Running Sum of 1d Array #1480 — Easy] (get comfortable submitting in Java)
- **Revision:** none (Day 1)
- **Learning Outcomes — after today I can:**
  - ✔ Compile and run a Java program from IDE and terminal
  - ✔ Explain the difference between JDK, JRE, and JVM
  - ✔ Explain what `main` is and why it's `static`
- **Deliverable:** GitHub repo `google-l3-java` created; `HelloWorld.java` + `Day01/RunningSum.java` pushed
**Inside Office (internship)**
- Learning goal: Git basics — `init`, `clone`, `add`, `commit`, `push`
- Observe: how your team's repo is structured (branches, main vs feature)
- Document: write a 5-line Git cheat sheet in your notes repo
**Notes:**
**Status:** ☐

**Resources today:** [Oracle: Getting Started](https://docs.oracle.com/en/java/) · Kunal Kushwaha "Java Setup" video · CTCI ch.1 intro

---

### Day 2 — Wed 08 Jul 2026 | Week 1 | Month 1
**Outside Office (3h)**
- **Java (A2):**
  - Primitive types (`int`, `long`, `double`, `char`, `boolean`, etc.) + sizes/ranges
  - Variables, literals, `final`, constants
  - Operators: arithmetic, relational, logical, assignment
  - Type casting (implicit widening vs explicit narrowing), integer overflow
- **Practice (LeetCode):**
  - [Add Two Integers #2235 — Easy]
  - [Convert the Temperature #2469 — Easy]
- **Revision (24h):** JDK/JRE/JVM distinction; re-run yesterday's program from terminal
- **Learning Outcomes:**
  - ✔ Choose the right primitive type for a value
  - ✔ Predict the result of a cast and identify overflow risk
- **Deliverable:** `Day02/OperatorsDemo.java` (prints results of each operator category) pushed
**Inside Office**
- Learning goal: Git branching — create a feature branch, understand PRs
- Observe: how a merge request / PR is opened and reviewed on your team
- Document: note the PR review checklist your team uses
**Notes:**
**Status:** ☐

**Resources today:** [Oracle: Primitive Data Types](https://docs.oracle.com/javase/tutorial/java/nutsandbolts/datatypes.html)

---

### Day 3 — Thu 09 Jul 2026 | Week 1 | Month 1
**Outside Office (3h)**
- **Java (A3 part 1):**
  - `if` / `else if` / `else`, ternary operator
  - `switch` statement + modern `switch` expressions (arrow form)
  - Reading input with `Scanner`
- **Practice (LeetCode):**
  - [Fizz Buzz #412 — Easy]
  - [Number of Steps to Reduce a Number to Zero #1342 — Easy]
- **Revision (24h):** casting + overflow; re-solve one problem from Day 2
- **Learning Outcomes:**
  - ✔ Write branching logic using both `if` and `switch`
  - ✔ Read typed input from the console
- **Deliverable:** `Day03/GradeCalculator.java` (reads a score, prints a grade via switch) pushed
**Inside Office**
- Learning goal: Docker — what an image vs a container is
- Observe: does the app ship in a container? Find the `Dockerfile`
- Document: note the base image and exposed ports
**Notes:**
**Status:** ☐

**Resources today:** [Oracle: Control Flow](https://docs.oracle.com/javase/tutorial/java/nutsandbolts/flow.html)

---

### Day 4 — Fri 10 Jul 2026 | Week 1 | Month 1
**Outside Office (3h)**
- **Java (A3 part 2):**
  - `for`, `while`, `do-while`, nested loops
  - `break`, `continue`, labeled break
  - Pattern printing (pyramids, triangles)
- **Practice (implement in Java, no LeetCode today):**
  - Factorial, sum of digits, reverse a number, prime check, print multiplication table, 3 star-patterns
- **Revision (24h):** switch expressions; re-solve Fizz Buzz without hints
- **Learning Outcomes:**
  - ✔ Choose the correct loop for a problem
  - ✔ Produce any pattern-printing output on demand
- **Deliverable:** `Day04/Patterns.java` + `Day04/NumberBasics.java` pushed
**Inside Office**
- Learning goal: Linux basics — `cd`, `ls`, `cat`, `grep`, `tail -f` on logs
- Observe: where the app writes logs; tail them while it runs
- Document: 6 Linux commands you used today
**Notes:**
**Status:** ☐

**Resources today:** [Oracle: The for/while Statements](https://docs.oracle.com/javase/tutorial/java/nutsandbolts/for.html)

---

### Day 5 — Sat 11 Jul 2026 | Week 1 | Month 1  *(WEEKEND — 8h)*
**Outside Office (8h)**
- **Deep dive — Java (A4): Methods & recursion basics**
  - Method declaration, parameters, return types, `void`
  - Method overloading, pass-by-value semantics in Java
  - Recursion fundamentals: base case, recursive case, call stack
  - Trace 3 recursive functions on paper (factorial, sum 1..n, power)
- **Build:** small console app — a menu-driven calculator using methods
- **Long coding session (timed, LeetCode):**
  - [Two Sum #1 — Easy]
  - [Palindrome Number #9 — Easy]
  - [Reverse Integer #7 — Medium]
  - [Fibonacci Number #509 — Easy] (write both iterative and recursive)
- **Mock:** none yet (mocks begin Month 3) — instead, 20-min timed re-solve of Two Sum explaining aloud
- **Weekly revision:** all of Week 1 (types, operators, control flow, loops)
- **Reflection (written):** what clicked, what was hard, one thing to repeat
- **Learning Outcomes:**
  - ✔ Decompose a problem into methods
  - ✔ Write and trace a recursive function and its call stack
- **Deliverable:** `Day05/Calculator.java` + all 4 LeetCode solutions + `week-01-reflection.md` pushed
**Inside Office (usually off — optional 30 min):**
- Optional: skim one PR in the team repo to see real Java style
**Notes:**
**Status:** ☐

**Resources today:** [Oracle: Defining Methods](https://docs.oracle.com/javase/tutorial/java/javaOO/methods.html) · Kunal Kushwaha "Methods & Recursion"

---

### Day 6 — Sun 12 Jul 2026 | Week 1 | Month 1  *(WEEKEND CHECKPOINT — 8h)*
**Outside Office (8h)**
- **Revision block (2h):** re-do Week 1 flashcards; re-solve Fizz Buzz + Two Sum cold
- **Mini-test (1h):** self-quiz — 10 questions on types/casting/loops/methods (write answers, then check)
- **Java (A5 start — 3h): Arrays**
  - 1D arrays: declaration, initialization, iteration, `Arrays.toString`
  - Common operations: max/min, sum, linear search, reverse in place
- **Practice (2h, LeetCode):**
  - [Find Numbers with Even Number of Digits #1295 — Easy]
  - [Maximum Subarray #53 — Medium] (intro to Kadane — just understand)
- **Progress review + goal tracking (fill Week 1 tracker row below)**
- **Learning Outcomes:**
  - ✔ Manipulate a 1D array (search, reverse, aggregate)
  - ✔ Self-assess Week 1 with a score
- **Deliverable:** `Day06/ArrayBasics.java` pushed; Week 1 tracker row filled
**Notes:**
**Status:** ☐

---

### Day 7 — Mon 13 Jul 2026 | Week 2 | Month 1
**Outside Office (3h)**
- **Java (A5 cont.): 2D arrays + intro to Strings**
  - 2D arrays: matrices, row/column traversal, transpose
  - `String` immutability, common methods (`charAt`, `substring`, `length`, `equals`)
- **Practice (LeetCode):**
  - [Transpose Matrix #867 — Easy]
  - [Valid Palindrome #125 — Easy]
- **Revision (24h):** 1D array operations from Day 6
- **Learning Outcomes:**
  - ✔ Traverse and transform a 2D matrix
  - ✔ Explain why Java Strings are immutable
- **Deliverable:** `Day07/MatrixOps.java` + `Day07/StringIntro.java` pushed
**Inside Office**
- Learning goal: REST API basics — HTTP methods (GET/POST/PUT/DELETE), status codes
- Observe: pick one endpoint in the app; note its method, path, and response shape
- Document: write the endpoint's request/response in your notes
**Notes:**
**Status:** ☐

**Resources today:** [Oracle: Arrays](https://docs.oracle.com/javase/tutorial/java/nutsandbolts/arrays.html)

---

## Week 1 Progress Tracker

| Metric | Target (Wk1) | Actual |
|---|---|---|
| Java topics done | A1–A4 | |
| LeetCode solved (cumulative) | ~12 | |
| Easy / Medium ratio | ~90/10 | |
| Days completed | 7/7 | |
| Confidence (1–5) | — | |
| Notes/reflection written | 1 | |

---

*Days 8–30 to be generated on approval — continuing A5–A9 (Strings deep, OOP full, exceptions), weekly weekend checkpoints, and revision cycles, ending Month 1 with a mini design-free coding assessment on Day 30.*
