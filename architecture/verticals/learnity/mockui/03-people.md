# MockUI — People Module

---

## People Overview

```
│  People                                                                 │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ┌────────────────┐  ┌────────────────┐  ┌──────────────┐  ┌────────┐ │
│  │   Students     │  │   Teachers     │  │   Classes    │  │Guardian│ │
│  │      28        │  │      6         │  │      3       │  │   4    │ │
│  │  manage →      │  │  manage →      │  │  manage →    │  │view →  │ │
│  └────────────────┘  └────────────────┘  └──────────────┘  └────────┘ │
```

---

## Students List

```
│  People / Students                           [ + Add Student ]         │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  [ Search students...          ]                                        │
│                                                                         │
│  ┌─────┬─────────────────┬───────────┬──────────────┬────────────────┐ │
│  │     │ Name            │ Grade     │ Enrollment # │ Email          │ │
│  ├─────┼─────────────────┼───────────┼──────────────┼────────────────┤ │
│  │ SS  │ Sam Student     │ Grade 10  │ STU-2025-001 │ student@demo.  │ │
│  │ JD  │ Jane Doe        │ Grade 11  │ STU-2025-002 │ jane@demo...   │ │
│  │ MK  │ Mike Kim        │ Grade 10  │ STU-2025-003 │ mike@demo...   │ │
│  └─────┴─────────────────┴───────────┴──────────────┴────────────────┘ │
│                                                                         │
│  Showing 3 of 28    [ < Prev ]  1  2  3  [ Next > ]                    │
```

### Add Student Modal

```
┌──────────────────────────────────────────────────┐
│  Add Student                                  [×] │
├──────────────────────────────────────────────────┤
│  First name          Last name                   │
│  [ Jane           ]  [ Smith         ]           │
│                                                  │
│  Email address                                   │
│  [ jane.smith@example.com             ]          │
│                                                  │
│  Grade level                                     │
│  [ Grade 10                           ]          │
│                                                  │
│  Enrollment number (optional)                    │
│  [ STU-2025-999                       ]          │
│                                                  │
│  [ Cancel ]              [ Create Student ]      │
└──────────────────────────────────────────────────┘
```

---

## Teachers List

```
│  People / Teachers                           [ + Add Teacher ]         │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  [ Search teachers...          ]                                        │
│                                                                         │
│  ┌─────┬──────────────────┬───────────────────┬───────────────────┐    │
│  │     │ Name             │ Subjects           │ Email             │    │
│  ├─────┼──────────────────┼───────────────────┼───────────────────┤    │
│  │ TT  │ Taylor Teacher   │ Math, Science      │ teacher@demo...   │    │
│  │ AB  │ Anna Brown       │ English, History   │ anna@demo...      │    │
│  └─────┴──────────────────┴───────────────────┴───────────────────┘    │
```

### Add Teacher Modal

```
┌──────────────────────────────────────────────────┐
│  Add Teacher                                  [×] │
├──────────────────────────────────────────────────┤
│  First name          Last name                   │
│  [ Anna           ]  [ Brown         ]           │
│                                                  │
│  Email address                                   │
│  [ anna.brown@example.com             ]          │
│                                                  │
│  Subjects (comma-separated)                      │
│  [ English, History                   ]          │
│                                                  │
│  Bio (optional)                                  │
│  [ ......................................]        │
│  [ ......................................]        │
│                                                  │
│  [ Cancel ]              [ Create Teacher ]      │
└──────────────────────────────────────────────────┘
```

---

## Classes Grid

```
│  People / Classes                             [ + New Class ]          │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ┌────────────────────────┐  ┌────────────────────────┐               │
│  │  Math Grade 10 2025/26 │  │  Science Grade 10      │               │
│  │  "Core math for G10"   │  │  "Physics and Chem"    │               │
│  │  👥 15 students         │  │  👥 12 students         │               │
│  │  👤 1 teacher           │  │  👤 2 teachers          │               │
│  │  [ Open ]              │  │  [ Open ]              │               │
│  └────────────────────────┘  └────────────────────────┘               │
│                                                                         │
│  ┌────────────────────────┐                                            │
│  │  English Grade 11      │                                            │
│  │  "Literature & Writing"│                                            │
│  │  👥 18 students         │                                            │
│  │  👤 1 teacher           │                                            │
│  │  [ Open ]              │                                            │
│  └────────────────────────┘                                            │
```

### New Class Modal

```
┌──────────────────────────────────────────────────┐
│  New Class                                    [×] │
├──────────────────────────────────────────────────┤
│  Class name                                      │
│  [ Math Grade 10 2025/26              ]          │
│                                                  │
│  Description (optional)                          │
│  [ Core mathematics for Grade 10...   ]          │
│                                                  │
│  [ Cancel ]                    [ Create ]        │
└──────────────────────────────────────────────────┘
```

---

## Class Detail

```
│  People / Classes / Math Grade 10 2025/26                              │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  Math Grade 10 2025/26                                                  │
│  "Core mathematics for Grade 10 students"                               │
│                                                                         │
│  Teachers                              [ + Add Teacher ]               │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ TT  Taylor Teacher  ·  Math, Science              [ Remove ]    │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  Students (15)                         [ + Add Student ]               │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ SS  Sam Student  ·  Grade 10  ·  STU-2025-001     [ Remove ]    │   │
│  │ JD  Jane Doe     ·  Grade 10  ·  STU-2025-002     [ Remove ]    │   │
│  │ MK  Mike Kim     ·  Grade 10  ·  STU-2025-003     [ Remove ]    │   │
│  │ ...                                                              │   │
│  └─────────────────────────────────────────────────────────────────┘   │
```

### Add Member Modal

```
┌──────────────────────────────────────────────────┐
│  Add Student to Class                         [×] │
├──────────────────────────────────────────────────┤
│  [ Search by name or email...         ]          │
│                                                  │
│  Results:                                        │
│  ○  Sam Student  ·  student@demo.school          │
│  ○  Jane Doe     ·  jane@demo.school             │
│  ○  Mike Kim     ·  mike@demo.school             │
│                                                  │
│  [ Cancel ]                      [ Add ]         │
└──────────────────────────────────────────────────┘
```

---

## Guardians (Planned)

```
│  People / Guardians                                                     │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │  ℹ️  Guardian management is coming in a future release.           │   │
│  │  Guardians are currently linked to students by platform admins.  │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  ┌─────┬───────────────┬──────────────────────┬──────────────────┐     │
│  │     │ Guardian      │ Student(s)           │ Email            │     │
│  ├─────┼───────────────┼──────────────────────┼──────────────────┤     │
│  │ GG  │ Grace Guardian│ Sam Student          │ guardian@demo... │     │
│  └─────┴───────────────┴──────────────────────┴──────────────────┘     │
```

