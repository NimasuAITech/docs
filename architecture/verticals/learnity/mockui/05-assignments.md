# MockUI — Assignments Module *(Planned)*

> Module: `edu-assignments`

---

## Assignments List — Teacher View

```
│  Assignments                                 [ + New Assignment ]      │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  [ All Courses ▼ ]  [ All Status ▼ ]                                   │
│                                                                         │
│  ┌────────────────┬──────────────────┬───────────┬──────────┬────────┐ │
│  │ Title          │ Course           │ Due Date  │Submitted │ Status │ │
│  ├────────────────┼──────────────────┼───────────┼──────────┼────────┤ │
│  │ Problem Set 1  │ Intro to Math    │ 20 Aug    │ 26/28    │[Graded]│ │
│  │ Problem Set 2  │ Intro to Math    │ 27 Aug    │ 14/28    │[Open]  │ │
│  │ Essay: Algebra │ Algebra Fund.    │ 30 Aug    │  0/28    │[Open]  │ │
│  └────────────────┴──────────────────┴───────────┴──────────┴────────┘ │
```

---

## New Assignment Form

```
│  Assignments / New Assignment                                           │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  Title *                                                                │
│  [ Problem Set 3: Quadratic Equations                    ]              │
│                                                                         │
│  Course *                          Class (optional)                     │
│  [ ▼ Introduction to Mathematics ] [ ▼ Math Grade 10  ]                │
│                                                                         │
│  Instructions                                                           │
│  [ Solve problems 1-15 from Chapter 3. Show all workings.  ]           │
│  [                                                           ]           │
│                                                                         │
│  Due date *                        Max points                           │
│  [ 2026-09-01    ]  [ 14:00 ]      [ 100 ]                              │
│                                                                         │
│  Attachments                                                            │
│  [ + Attach file ]                                                      │
│                                                                         │
│  [ Cancel ]                              [ Create Assignment ]          │
```

---

## Assignment Detail — Teacher View (Grading)

```
│  Assignments / Problem Set 1                                            │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  Problem Set 1 · Intro to Mathematics                                   │
│  Due: 20 Aug 2026  ·  Max: 100 pts  ·  26/28 submitted                │
│                                                                         │
│  Tabs: [ Submissions (26) ] [ Not Submitted (2) ]                      │
│                                                                         │
│  ┌─────────────────┬──────────────────────────┬────────────┬─────────┐ │
│  │ Student         │ Submitted                │ Score      │ Status  │ │
│  ├─────────────────┼──────────────────────────┼────────────┼─────────┤ │
│  │ Sam Student     │ 19 Aug 2026 14:32        │ 92/100     │ [Graded]│ │
│  │ Jane Doe        │ 20 Aug 2026 09:15        │ —          │ [Grade] │ │
│  │ Mike Kim        │ 20 Aug 2026 11:00        │ 85/100     │ [Graded]│ │
│  └─────────────────┴──────────────────────────┴────────────┴─────────┘ │
```

---

## Grading Modal

```
┌──────────────────────────────────────────────────────────┐
│  Grade Submission — Jane Doe                          [×] │
├──────────────────────────────────────────────────────────┤
│  Submitted: 20 Aug 2026 09:15                            │
│                                                          │
│  Submission:                                             │
│  ┌────────────────────────────────────────────────────┐  │
│  │  📄  problem_set1_jane.pdf  (1.2 MB)  [View]       │  │
│  └────────────────────────────────────────────────────┘  │
│                                                          │
│  Score (out of 100)                                      │
│  [ 88 ]                                                  │
│                                                          │
│  Feedback (optional)                                     │
│  [ Good work! Minor arithmetic error in Q7.     ]        │
│  [                                              ]        │
│                                                          │
│  [ Cancel ]                          [ Save Grade ]      │
└──────────────────────────────────────────────────────────┘
```

---

## Assignments — Student View

```
│  Assignments                                                            │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ┌────────────────┬──────────────────┬───────────┬────────────────────┐│
│  │ Title          │ Course           │ Due Date  │ Status             ││
│  ├────────────────┼──────────────────┼───────────┼────────────────────┤│
│  │ Problem Set 1  │ Intro to Math    │ 20 Aug    │ ✓ 92/100           ││
│  │ Problem Set 2  │ Intro to Math    │ 27 Aug    │ [ Submit ]         ││
│  │ Essay: Algebra │ Algebra Fund.    │ 30 Aug    │ [ Submit ]         ││
│  └────────────────┴──────────────────┴───────────┴────────────────────┘│
```

### Submit Assignment Modal

```
┌──────────────────────────────────────────────────────────┐
│  Submit: Problem Set 2                                [×] │
├──────────────────────────────────────────────────────────┤
│  Instructions:                                           │
│  Solve problems 1-15 from Chapter 3. Show all workings.  │
│                                                          │
│  Due: 27 Aug 2026 14:00                                  │
│                                                          │
│  Upload your work                                        │
│  [ + Choose file ]                                       │
│                                                          │
│  Or write your answer:                                   │
│  [ ...............................................  ]     │
│  [ ...............................................  ]     │
│                                                          │
│  [ Cancel ]                          [ Submit ]          │
└──────────────────────────────────────────────────────────┘
```

