# MockUI — Assessments Module *(Planned)*

> Module: `edu-assessments`

---

## Exams List

```
│  Assessments                                       [ + New Exam ]      │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  Tabs: [ Exams ] [ Question Bank ]                                      │
│                                                                         │
│  ┌──────────────────┬──────────────────┬──────────┬────────┬─────────┐ │
│  │ Exam Title       │ Course           │ Date     │ Q's    │ Status  │ │
│  ├──────────────────┼──────────────────┼──────────┼────────┼─────────┤ │
│  │ Mid-term Exam    │ Intro to Math    │ 01 Sep   │ 20     │[Active] │ │
│  │ Chapter 1 Test   │ Intro to Math    │ 15 Aug   │ 10     │[Closed] │ │
│  │ Algebra Quiz     │ Algebra Fund.    │ —        │  5     │[Draft]  │ │
│  └──────────────────┴──────────────────┴──────────┴────────┴─────────┘ │
```

---

## New Exam Builder

```
│  Assessments / New Exam                                                 │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  Exam title *                                                           │
│  [ Mid-term Exam — Number Systems                         ]             │
│                                                                         │
│  Course *                          Duration (minutes)                  │
│  [ ▼ Intro to Mathematics     ]    [ 60 ]                               │
│                                                                         │
│  Scheduled start                   Auto-close                          │
│  [ 2026-09-01 ] [ 09:00 ]          [ ] Auto-close after duration       │
│                                                                         │
│  Instructions                                                           │
│  [ Answer all questions. Show your work for full marks.    ]            │
│                                                                         │
│  ──────────────────────────────────────────────────────────────────── │
│  Questions                                          [ + From Bank ]     │
│  ──────────────────────────────────────────────────────────────────── │
│                                                                         │
│  Q1: MCQ                                           [↑][↓][ Remove ]   │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ Which property does a + b = b + a represent?                    │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│  (●) A  Commutative     (○) B  Associative                              │
│  (○) C  Distributive   (○) D  Identity                                 │
│  Points: [ 5 ]                                                          │
│                                                                         │
│  Q2: Short Answer                                  [↑][↓][ Remove ]   │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ Simplify: 2x + 3x - x                                          │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│  Model answer: [ 4x ]   Points: [ 5 ]                                   │
│                                                                         │
│  [ + Add MCQ ]  [ + Add Short Answer ]  [ + Add Long Answer ]          │
│                                                                         │
│  [ Save Draft ]                                [ Publish Exam ]        │
```

---

## Question Bank

```
│  Assessments / Question Bank                      [ + New Question ]   │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  [ Filter by topic: ▼ All ]  [ Filter by type: ▼ All ]                 │
│  [ Search questions...                          ]                       │
│                                                                         │
│  ┌────────────────────────────────────────────┬──────┬────────┬──────┐ │
│  │ Question                                   │ Type │ Topic  │ Pts  │ │
│  ├────────────────────────────────────────────┼──────┼────────┼──────┤ │
│  │ Which is an irrational number?             │ MCQ  │ Nums   │  5   │ │
│  │ What is 2 + 3 × 4?                         │ MCQ  │ Arith  │  5   │ │
│  │ Simplify: 2x + 3x - x                      │ Short│ Algebra│  5   │ │
│  └────────────────────────────────────────────┴──────┴────────┴──────┘ │
```

---

## Exam Taking — Student View

```
│  Mid-term Exam — Number Systems                                         │
│  Time remaining: 48:32  ──────────────────────────── [ Submit Exam ]   │
│                                                                         │
│  ┌──────────────────┬───────────────────────────────────────────────┐  │
│  │  QUESTIONS       │  Question 3 of 20                             │  │
│  │                  │  ─────────────────────────────────────────   │  │
│  │  ✓  Q1  MCQ      │  Which property does a + b = b + a           │  │
│  │  ✓  Q2  MCQ      │  represent?                                  │  │
│  │  →  Q3  MCQ      │                                              │  │
│  │     Q4  Short    │  (●) A  Commutative                          │  │
│  │     Q5  MCQ      │  (○) B  Associative                          │  │
│  │     Q6  Long     │  (○) C  Distributive                         │  │
│  │     ...          │  (○) D  Identity                             │  │
│  │                  │                                              │  │
│  │  Answered: 2/20  │  [ ← Previous ]          [ Next → ]         │  │
│  └──────────────────┴───────────────────────────────────────────────┘  │
```

---

## Results View — Student

```
│  Mid-term Exam — Results                                                │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ✓ Exam submitted on 01 Sep 2026 at 09:48                              │
│                                                                         │
│  Your score                                                             │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │              78 / 100                                           │   │
│  │         ████████████████░░░░  78%                               │   │
│  │         Grade: B+                                               │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  Question Breakdown                                                     │
│  ┌──────────┬────────────────────────────────────┬────────┬─────────┐  │
│  │ Q        │ Your Answer                        │ Points │ Result  │  │
│  ├──────────┼────────────────────────────────────┼────────┼─────────┤  │
│  │ Q1       │ Commutative  ✓                     │  5/5   │ ✓       │  │
│  │ Q2       │ 14  ✓                              │  5/5   │ ✓       │  │
│  │ Q3       │ 4x  ✗ (expected: 4x)               │  0/5   │ ✗       │  │
│  └──────────┴────────────────────────────────────┴────────┴─────────┘  │
```

