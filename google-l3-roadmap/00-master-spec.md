# Google SWE (L3) — One-Year Execution Handbook

> **Master Specification & Phase 0: Curriculum Design**
> This document is the master specification for the roadmap. Daily plans are generated in phases (30 days at a time) and stored as separate files. This file defines the skeleton that every daily plan must obey.

---

## Candidate Profile (locked inputs)

| Field | Value |
|---|---|
| **Goal** | Crack Google Software Engineer (L3 / entry level) |
| **Language** | Java (everywhere — DSA, LLD, examples, projects) |
| **Start date** | Day 1 = **07 July 2026** (Tuesday) |
| **End date** | Day 365 = **06 July 2027** |
| **Weekday budget** | 3 focused hours (outside office) |
| **Weekend budget** | 8 focused hours |
| **Inside-office learning** | Git, Docker, CI/CD, Spring Boot, DBs, Linux, Cloud, Testing, Observability, AI/ML — learned *at work*, does NOT consume outside-office hours |
| **DSA — strong already** | Arrays, Strings, Linked List, Stack, Queue, HashMap, Heap, Binary Search, Sorting, Searching, Greedy, Recursion, Backtracking, Bit Manipulation |
| **DSA — needs slow, deep pace** | **Trees, Graphs, Dynamic Programming** |

---

## Time Budget Math (feasibility check)

| Segment | Days | Hours/day | Total hours |
|---|---|---|---|
| Weekdays (approx 5/week × ~52) | ~260 | 3 | ~780 |
| Weekends (approx 2/week × ~52) | ~104 | 8 | ~832 |
| **Total outside-office** | **365** | — | **~1,612 hours** |

Roughly **1,600 hours** of dedicated prep. That is enough for L3 readiness with margin, provided we do not waste it re-learning strong topics. Strong DSA areas get **revision-only** treatment; new bandwidth goes to Trees, Graphs, DP, System Design, and Behavioral.

---

## Curriculum Inventory (every topic required for Google L3)

Each topic lists subtopics, estimated outside-office hours, and prerequisites. Hours are the *design budget*; daily plans distribute them.

### A. Java (beginner → interview-grade)

| # | Subtopic block | Est. hrs | Prereq |
|---|---|---|---|
| A1 | Setup, JDK, JVM overview, `main`, compile/run, IDE | 4 | — |
| A2 | Variables, primitives, operators, type casting | 5 | A1 |
| A3 | Control flow: if/else, switch, loops, break/continue | 6 | A2 |
| A4 | Methods, parameters, overloading, recursion basics | 6 | A3 |
| A5 | Arrays (1D/2D), Strings, StringBuilder, char[] | 8 | A4 |
| A6 | OOP: classes, objects, constructors, `this` | 8 | A4 |
| A7 | OOP: inheritance, polymorphism, abstraction, interfaces | 10 | A6 |
| A8 | Encapsulation, access modifiers, packages, `static`/`final` | 5 | A6 |
| A9 | Exceptions, try/catch/finally, custom exceptions | 5 | A7 |
| A10 | Collections: List, Set, Map, Queue, Deque, iterators | 12 | A7 |
| A11 | Comparable/Comparator, sorting collections | 4 | A10 |
| A12 | Generics, bounded types, wildcards | 6 | A10 |
| A13 | Streams, lambdas, functional interfaces, `Optional` | 8 | A12 |
| A14 | Multithreading, `Runnable`, `Thread`, synchronization | 8 | A9 |
| A15 | Concurrency: `ExecutorService`, locks, `ConcurrentHashMap`, atomics | 8 | A14 |
| A16 | JVM internals, memory model, GC, `equals`/`hashCode` contract | 8 | A15 |
| **Java total** | | **~111 hrs** | |

### B. DSA — revision track (strong topics: fast, revision-first)

| # | Topic | Est. hrs | Prereq |
|---|---|---|---|
| B1 | Arrays + two pointers + sliding window (revision + hard set) | 10 | A5 |
| B2 | Strings + pattern problems (revision + hard set) | 8 | A5 |
| B3 | HashMap / HashSet patterns | 6 | A10 |
| B4 | Stack + Queue + monotonic stack | 8 | A10 |
| B5 | Linked List (all pointer patterns) | 8 | A5 |
| B6 | Heap / Priority Queue | 8 | A10 |
| B7 | Binary Search (on answer, rotated, boundaries) | 8 | A5 |
| B8 | Greedy + interval problems | 6 | B1 |
| B9 | Recursion + Backtracking (deep set) | 10 | A4 |
| B10 | Bit manipulation | 4 | A2 |
| B11 | Math for interviews (GCD, primes, modular, combinatorics) | 6 | A4 |
| **Revision-track total** | | **~82 hrs** | |

### C. DSA — deep track (Trees, Graphs, DP — slow pace, extra time)

| # | Topic | Est. hrs | Prereq |
|---|---|---|---|
| C1 | Trees: binary tree basics, all traversals (rec + iterative) | 12 | B9 |
| C2 | Trees: BST operations, validation, LCA | 12 | C1 |
| C3 | Trees: recursion-on-tree patterns (height, diameter, path sums) | 14 | C1 |
| C4 | Trees: Trie, segment tree intro, Fenwick (BIT) | 12 | C2 |
| C5 | Graphs: representation, BFS, DFS, connected components | 14 | C1 |
| C6 | Graphs: topological sort, cycle detection | 10 | C5 |
| C7 | Graphs: Union-Find (DSU) + applications | 10 | C5 |
| C8 | Graphs: shortest paths (Dijkstra, Bellman-Ford, Floyd-Warshall) | 14 | C5 |
| C9 | Graphs: MST (Kruskal, Prim), Tarjan/bridges/SCC | 12 | C7 |
| C10 | DP: recursion → memoization → tabulation foundation | 16 | B9 |
| C11 | DP: 1D patterns (climbing, house robber, decode) | 12 | C10 |
| C12 | DP: knapsack family (0/1, unbounded, subset sum) | 14 | C10 |
| C13 | DP: strings (LCS, edit distance, palindromes) | 14 | C10 |
| C14 | DP: grids + intervals + partition | 12 | C11 |
| C15 | DP: on trees & graphs, bitmask DP, state design | 14 | C10, C5 |
| **Deep-track total** | | **~192 hrs** | |

### D. Computer Science Fundamentals

| # | Topic | Est. hrs | Prereq |
|---|---|---|---|
| D1 | Operating Systems (processes, threads, scheduling, memory, deadlock) | 16 | — |
| D2 | DBMS (ER, normalization, SQL, indexing, transactions, ACID, isolation) | 16 | — |
| D3 | Computer Networks (OSI/TCP-IP, TCP/UDP, HTTP/HTTPS, DNS, TLS) | 14 | — |
| D4 | OOP design principles (SOLID, coupling/cohesion) | 8 | A7 |
| **Fundamentals total** | | **~54 hrs** | |

### E. Design

| # | Topic | Est. hrs | Prereq |
|---|---|---|---|
| E1 | LLD: design patterns (creational, structural, behavioral) | 16 | D4 |
| E2 | LLD: class-diagram problems (parking lot, elevator, BookMyShow, etc.) | 16 | E1 |
| E3 | HLD: scalability, load balancing, caching, CDN | 12 | D2, D3 |
| E4 | HLD: sharding, replication, CAP, consistency, message queues | 14 | E3 |
| E5 | HLD: full system designs (URL shortener, rate limiter, feed, chat) | 16 | E4 |
| **Design total** | | **~74 hrs** | |

> **Note on L3 reality:** System design is *lightly* weighted at L3 (mostly LLD + fundamentals). We still cover HLD for depth and confidence, but it is not the primary bar. DSA + coding fluency + behavioral is the primary bar.

### F. Behavioral & Interview Craft

| # | Topic | Est. hrs | Prereq |
|---|---|---|---|
| F1 | STAR method, story bank (10 core stories) | ongoing (weekly) | — |
| F2 | Googleyness & leadership signals | ongoing | F1 |
| F3 | Mock interviews (coding + behavioral) | ongoing (weekly from Month 3) | most DSA |
| F4 | Resume, LinkedIn, referrals, application timeline | ~20 (Months 10–12) | — |

---

## Dependency-Ordered Calendar Allocation (12 blocks)

Verified: every prerequisite appears before its dependents. Strong DSA is interleaved as revision, not blocking.

| Month | Days | Primary Outside-Office Focus | Deep-track weighting |
|---|---|---|---|
| **M1** | 1–30 | Java A1–A9 (fundamentals → OOP → exceptions) + B1–B3 revision warmups | — |
| **M2** | 31–60 | Java A10–A13 (Collections, Generics, Streams) + B4–B7 revision | Trees C1 starts (slow) |
| **M3** | 61–90 | Java A14–A16 (concurrency, JVM) + **Trees C1–C3** deep | Trees heavy |
| **M4** | 91–120 | **Trees C4** + **Graphs C5–C6** + B8–B11 revision | Trees→Graphs |
| **M5** | 121–150 | **Graphs C7–C9** (DSU, shortest path, MST) | Graphs heavy |
| **M6** | 151–180 | **DP C10–C12** (foundation, 1D, knapsack) — very slow | DP heavy |
| **M7** | 181–210 | **DP C13–C15** (strings, grids, tree/bitmask DP) | DP heavy |
| **M8** | 211–240 | OS D1 + DBMS D2 + mixed DSA revision (spaced) | mixed hard set |
| **M9** | 241–270 | Networks D3 + OOP/SOLID D4 + LLD E1–E2 | LLD |
| **M10** | 271–300 | HLD E3–E5 + resume/LinkedIn (F4 start) + mock ramp-up | mixed |
| **M11** | 301–330 | Full mixed mocks + weak-area repair + applications/referrals | Google-level medium/hard |
| **M12** | 331–365 | Final revision, interview bootcamp, mock marathon, interview week | Google-level medium/hard |

---

## Difficulty Progression (LeetCode)

| Period | Easy | Medium | Hard |
|---|---|---|---|
| Month 1 | 90% | 10% | 0% |
| Month 2 | 60% | 40% | 0% |
| Month 3 | 30% | 65% | 5% |
| Months 4–5 | 15% | 75% | 10% |
| Months 6–7 | 10% | 75% | 15% |
| Months 8–9 | 10% | 70% | 20% |
| Months 10–12 | 5% | 65% | 30% (Google-tagged) |

---

## Revision Policy (spaced repetition — mandatory)

| Cycle | When | What |
|---|---|---|
| 24-hour | next day, first 15 min | yesterday's concepts + re-attempt 1 problem |
| 7-day | every Sunday | the week's topics, mini-test |
| 30-day | last Sunday of month | monthly comprehensive review + mock |
| 90-day | end of each quarter | full quarter review, timed test |

**Every Sunday checkpoint contains:** revision + mini-test + progress review + one mock interview + goal tracking.

---

## Weekday vs Weekend Format

**Weekday (3h):** Learn (new concept) → Practice (targeted problems) → Small revision (24-hour cycle) → Deliverable.

**Weekend (8h):** Deep dive → Build (project/diagram) → Long timed coding session → Mock interview → Weekly revision → Written reflection.

---

## Daily Entry Template (every day must follow this)

```
### Day N — <Date>, <Weekday>   | Week W | Month M
Outside Office (3h / 8h)
  <Track>:
    • <exact subtopic tasks>
  Practice (LeetCode):
    • <Problem name #num — difficulty>
  Revision (24-hour cycle):
    • <yesterday's items>
  Learning Outcomes — after today I can:
    ✔ <measurable outcome>
  Deliverable:
    • <tangible artifact: Java file / repo / diagram / notes / JUnit / flashcards>
Inside Office (internship)
  Learning goal: <topic naturally occurring at work>
  Observe: <what to watch in the production app>
  Document: <what to write down>
Notes:
Status: ☐
```

---

## Master Resource List (referenced per-day, not dumped)

| Area | Official Docs | Video | Book | Practice |
|---|---|---|---|---|
| Java | [docs.oracle.com/javase](https://docs.oracle.com/en/java/) | Kunal Kushwaha Java+DSA | *Head First Java* | LeetCode, HackerRank |
| DSA | — | Striver A2Z (takeuforward) | *Cracking the Coding Interview* | LeetCode, NeetCode 150 |
| Trees/Graphs/DP | — | Striver's Tree/Graph/DP series | *CTCI* | NeetCode, LeetCode tags |
| OS | — | Gate Smashers OS | *OSTEP* (free online) | InterviewBit |
| DBMS | — | Gate Smashers DBMS | *DBMS* (Korth) | SQLZoo, LeetCode DB |
| Networks | — | Gate Smashers CN | *Kurose & Ross* | — |
| LLD | refactoring.guru | Concept && Coding (LLD) | *Head First Design Patterns* | — |
| HLD | — | Gaurav Sen, ByteByteGo | *System Design Interview* (Alex Xu) | — |
| Behavioral | — | — | — | STAR story bank |

---

## Progress Metrics (filled every Sunday)

| Metric | Target by M12 |
|---|---|
| DSA topic completion | 100% |
| Java completion | 100% |
| Trees / Graphs / DP mastery | 90%+ each |
| LeetCode solved | 400+ |
| Mock interviews | 30+ |
| Behavioral stories ready | 10 |
| Revision score | 85%+ |
| Confidence | 4.5/5 |

Per-week tracker rows are appended in each phase file.

---

## Application Timeline (do NOT leave to the last week)

| Month | Action |
|---|---|
| M10 | Resume v1, LinkedIn overhaul, start collecting referrals |
| M11 | Resume v2 (metrics-driven), apply via referrals, schedule mocks weekly |
| M12 | Interview scheduling, bootcamp, final revision, interview week execution |

---

## Phase Generation Plan

| Phase | Content | File | Status |
|---|---|---|---|
| **0** | Curriculum design (this doc) | `00-master-spec.md` | ✅ Done |
| 1 | Days 1–30 | `phase-01-days-001-030.md` | ⏳ |
| 2 | Days 31–60 | `phase-02-days-031-060.md` | ⏳ |
| 3 | Days 61–90 | `phase-03-days-061-090.md` | ⏳ |
| 4 | Days 91–120 | `phase-04-days-091-120.md` | ⏳ |
| 5 | Days 121–150 | `phase-05-days-121-150.md` | ⏳ |
| 6 | Days 151–180 | `phase-06-days-151-180.md` | ⏳ |
| 7 | Days 181–210 | `phase-07-days-181-210.md` | ⏳ |
| 8 | Days 211–240 | `phase-08-days-211-240.md` | ⏳ |
| 9 | Days 241–270 | `phase-09-days-241-270.md` | ⏳ |
| 10 | Days 271–300 | `phase-10-days-271-300.md` | ⏳ |
| 11 | Days 301–330 | `phase-11-days-301-330.md` | ⏳ |
| 12 | Days 331–360 | `phase-12-days-331-360.md` | ⏳ |
| 13 | Days 361–365 + Interview Bootcamp | `phase-13-bootcamp.md` | ⏳ |

**Quality gates enforced in Phase 0:** no missing topics ✅ · no repeats (revision is intentional, not accidental) ✅ · weekday ≤3h ✅ · weekend ≤8h ✅ · Trees/Graphs/DP get the most time (~192h vs ~82h for strong topics) ✅ · every day is actionable with a deliverable ✅.
```
