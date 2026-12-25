# MockUI — Courses Module

---

## Course List — Teacher View

```
│  Courses                                      [ + New Course ]         │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  My Courses                                                             │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ Introduction to Mathematics               [Published]           │   │
│  │ A comprehensive intro for Grade 10 · 2 units · 3 lessons        │   │
│  │ 28 students enrolled                                            │   │
│  │ [ Edit ]   [ Preview ]                                          │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ Algebra Fundamentals                        [Draft]             │   │
│  │ Advanced algebra concepts · 0 units                             │   │
│  │ 0 students enrolled                                             │   │
│  │ [ Edit ]   [ Preview ]                                          │   │
│  └─────────────────────────────────────────────────────────────────┘   │
```

---

## Course List — Student View

```
│  Courses                                                                │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  My Learning                                                            │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ Introduction to Mathematics                                      │   │
│  │ ████████░░░░  2 / 3 lessons complete                             │   │
│  │ [ Continue Learning → ]                                          │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  Explore Courses                                                        │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ Algebra Fundamentals               [Published]                   │   │
│  │ Advanced algebra for Grade 10      Taylor Teacher                │   │
│  │ [ Enroll ]                                                       │   │
│  └─────────────────────────────────────────────────────────────────┘   │
```

---

## New Course Form

```
│  Courses / New Course                                                   │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  Create a new course                                                    │
│                                                                         │
│  Course title *                                                         │
│  [ Introduction to Physics                              ]               │
│                                                                         │
│  Description                                                            │
│  [ An exploration of mechanics and thermodynamics...    ]               │
│  [                                                      ]               │
│                                                                         │
│  [ Cancel ]                               [ Create Course ]             │
```

---

## Course Builder

```
│  Courses / Introduction to Mathematics / Edit             [Published]  │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ┌──────────────────────┬───────────────────────────────────────────┐  │
│  │  SECTIONS & LESSONS  │  LESSON EDITOR                            │  │
│  │                      │                                           │  │
│  │  ▼ Unit 1: Number    │  Real Numbers and Their Properties        │  │
│  │      Systems         │  Type: rich_text  [✓ Free Preview]        │  │
│  │                      │  ─────────────────────────────────────    │  │
│  │    → Real Numbers    │  ┌─────────────────────────────────────┐  │  │
│  │      [rich_text] ✓FP │  │ Real numbers include all rational   │  │  │
│  │                      │  │ and irrational numbers...           │  │  │
│  │    + Number Quiz     │  │                                     │  │  │
│  │      [quiz]          │  │                                     │  │  │
│  │                      │  └─────────────────────────────────────┘  │  │
│  │  ▶ Unit 2: Algebra   │                                           │  │
│  │      Basics          │                    [ Save Changes ]       │  │
│  │                      │                                           │  │
│  │  [ + Add Lesson ]    │                                           │  │
│  │  [ + Add Section ]   │                                           │  │
│  ├──────────────────────┴───────────────────────────────────────────┤  │
│  │  [ Archive Course ]                     [ Publish Course ]       │  │
│  └──────────────────────────────────────────────────────────────────┘  │
```

### Add Lesson Form (inline in left panel)

```
│  ▼ Unit 1: Number Systems              │
│    Real Numbers          [rich_text]   │
│    Number Quiz           [quiz]        │
│  ─────────────────────────────────── │
│  New lesson name:                      │
│  [ Fractions and Decimals         ]   │
│  Type: (• rich_text) (○ pdf)          │
│         (○ video)    (○ quiz)          │
│  [ Cancel ]  [ Add ]                  │
```

---

## Lesson Editor — PDF Type

```
│  LESSON EDITOR                                                          │
│  ──────────────────────────────────────────────────────────────────── │
│  Chapter 1: Real Numbers  ·  pdf  [ ] Free Preview                     │
│                                                                         │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │                                                                │    │
│  │   📄  No file uploaded                                          │    │
│  │                                                                │    │
│  │   [ Upload PDF ]                                               │    │
│  │   Accepted: .pdf  ·  Max size: 50MB                           │    │
│  │                                                                │    │
│  └────────────────────────────────────────────────────────────────┘    │
```

After upload:
```
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │  📄  chapter1-real-numbers.pdf  (2.4 MB)         [ Remove ]   │    │
│  └────────────────────────────────────────────────────────────────┘    │
```

---

## Lesson Editor — Video Type

```
│  LESSON EDITOR                                                          │
│  ──────────────────────────────────────────────────────────────────── │
│  Intro Video  ·  video  [ ] Free Preview                                │
│                                                                         │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │  🎬  No video uploaded                                          │    │
│  │                                                                │    │
│  │  [ Upload Video ]                                              │    │
│  │  Accepted: .mp4 .mov  ·  Max size: 2GB                        │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                         │
│  After upload (processing):                                             │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │  ⏳  Processing... (this may take a few minutes)               │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                         │
│  After processing:                                                      │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │  ▶  [   Mux Video Player   ]                                   │    │
│  │     intro-video.mp4  ·  4:32  · [ Remove ]                    │    │
│  └────────────────────────────────────────────────────────────────┘    │
```

---

## Lesson Editor — Quiz Type

```
│  LESSON EDITOR                                                          │
│  ──────────────────────────────────────────────────────────────────── │
│  Number Sets Quiz  ·  quiz  [ ] Free Preview                            │
│                                                                         │
│  Question 1                                           [ Remove ]       │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │ Which of the following is an irrational number?               │    │
│  └────────────────────────────────────────────────────────────────┘    │
│  (○) A  [ 3/4                                    ]                      │
│  (●) B  [ √2                                     ]  ← correct           │
│  (○) C  [ 0.5                                    ]                      │
│  (○) D  [ −7                                     ]                      │
│                                                                         │
│  Question 2                                           [ Remove ]       │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │ What is 2 + 3 × 4?                                            │    │
│  └────────────────────────────────────────────────────────────────┘    │
│  (○) A  [ 20                                     ]                      │
│  (●) B  [ 14                                     ]  ← correct           │
│  (○) C  [ 24                                     ]                      │
│  (○) D  [ 10                                     ]                      │
│                                                                         │
│  [ + Add Question ]                                                     │
│                                                              [ Save ]  │
```

---

## Course Detail — Student View (Pre-Enroll)

```
│  Courses / Introduction to Mathematics                                  │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  Introduction to Mathematics                         [Published]       │
│  A comprehensive introduction for Grade 10                              │
│  Created by Taylor Teacher                                              │
│                                                                         │
│  Course contents                                                        │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ ▼ Unit 1: Number Systems                                        │   │
│  │    📄  Real Numbers and Their Properties  [Free Preview]        │   │
│  │    🔒  Number Sets Quiz                                          │   │
│  │ ▼ Unit 2: Algebra Basics                                        │   │
│  │    🔒  Variables and Expressions                                 │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│                                      [ Enroll in this Course ]         │
```

---

## Course Player — Student View

```
│  Introduction to Mathematics                                            │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ┌────────────────────────┬──────────────────────────────────────────┐ │
│  │  UNIT 1: NUMBER SYSTEMS│  Real Numbers and Their Properties       │ │
│  │                        │  ─────────────────────────────────────  │ │
│  │  ✓ Real Numbers        │                                          │ │
│  │  → Number Sets Quiz    │  Real numbers include all rational and   │ │
│  │                        │  irrational numbers. They can be         │ │
│  │  UNIT 2: ALGEBRA BASICS│  represented on a number line.          │ │
│  │                        │                                          │ │
│  │    Variables &         │  Key properties:                         │ │
│  │    Expressions         │  • Commutative: a + b = b + a           │ │
│  │                        │  • Associative: (a + b) + c = a + (b+c) │ │
│  │                        │  • Distributive: a(b + c) = ab + ac     │ │
│  │  ─────────────────     │                                          │ │
│  │  2 / 3 complete        │                                          │ │
│  │  ████████░░░░          │               [ ✓ Mark Complete ]        │ │
│  └────────────────────────┴──────────────────────────────────────────┘ │
```

### Quiz Player

```
│  Number Sets Quiz                                                       │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  Question 1 of 2                                                        │
│                                                                         │
│  Which of the following is an irrational number?                        │
│                                                                         │
│  (○) 3/4                                                                │
│  (●) √2                                                                 │
│  (○) 0.5                                                                │
│  (○) −7                                                                 │
│                                                                         │
│  Question 2 of 2                                                        │
│                                                                         │
│  What is 2 + 3 × 4?                                                     │
│                                                                         │
│  (○) 20                                                                 │
│  (●) 14                                                                 │
│  (○) 24                                                                 │
│  (○) 10                                                                 │
│                                                                         │
│                                            [ Submit Quiz ]              │
```

After submit:
```
│  ✓ Quiz complete — Score: 2/2 (100%)                                    │
│                                              [ Next Lesson → ]         │
```

