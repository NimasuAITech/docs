# MockUI — Dashboard

The shell layout is shared across all dashboard pages.

---

## Shell Layout

```
┌─────────────────────────────────────────────────────────────────────────┐
│  HEADER                                                                 │
│  [L] Demo School                                    [☀/🌙]  [AA avatar] │
├──────────────┬──────────────────────────────────────────────────────────┤
│  SIDEBAR     │  PAGE CONTENT                                            │
│              │                                                          │
│  Dashboard   │                                                          │
│  People      │                                                          │
│  Courses     │                                                          │
│  Assignments │                                                          │
│  Assessments │                                                          │
│  Live        │                                                          │
│  Messaging   │                                                          │
│  Reports     │                                                          │
│  Modules     │                                                          │
│  Settings    │                                                          │
│              │                                                          │
│  ─────────── │                                                          │
│  [AA] Alex A │                                                          │
│  admin@demo  │                                                          │
└──────────────┴──────────────────────────────────────────────────────────┘
```

Sidebar links are driven by installed modules. Links missing = module not installed.

---

## Dashboard Stat Cards *(As-Built)*

`apps/web/app/(dashboard)/dashboard/page.tsx` renders a role-relevant set of stat
cards, each computed from real data inside a single `withTenant()` query and each
gated on the relevant module being active. Role is derived from capability:
**admin** = `tenantRole` owner/admin; **teacher** = `can(user,"edu:assignment:grade")`
(and not admin); **student** = `can(user,"edu:assignment:submit")`.

| Role | Cards (module-gated) |
|---|---|
| **Institution admin** | **People** (student + teacher profiles) · **Active Modules** · **Live Today** (sessions scheduled today) · **Announcements** (posted to date) |
| **Teacher** | **Courses Taught** (`eduCourses.createdBy = me`) · **To Grade** (submissions with `status:"submitted"` on my assignments) · **Upcoming Live** (future scheduled) · **Unread** (my unread notifications) |
| **Student / learner** | **My Courses** (active enrollments) · **Pending Work** (published assignments in my courses with no submission) · **Upcoming Live** · **Unread** |

Each card only appears when its module is in `tenant.activeModules` (e.g. no
**Announcements**/**Unread** card without `edu-messaging`, no live card without
`edu-live`). Cards link to the relevant dashboard page.

---


## Dashboard — Institution Admin

```
│  Welcome back, Alex Admin                   Mon, 24 Aug 2026           │
│  Demo School                                                            │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐        │
│  │   Total Users   │  │ Active Courses  │  │    Classes      │        │
│  │       32        │  │       4         │  │       3         │        │
│  │  ↑ 3 this week  │  │  2 draft        │  │  28 students    │        │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘        │
│                                                                         │
│  ┌─────────────────┐  ┌─────────────────┐                             │
│  │ Modules Active  │  │  Storage Used   │                             │
│  │      11         │  │   2.4 GB / 10GB │                             │
│  └─────────────────┘  └─────────────────┘                             │
│                                                                         │
│  Quick Actions                                                          │
│  [ + New Course ]  [ + Add Student ]  [ + Add Teacher ]  [ Reports ]  │
│                                                                         │
│  Recent Activity                                                        │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ Sam Student enrolled in "Introduction to Mathematics"  2m ago   │   │
│  │ Taylor Teacher published "Algebra Fundamentals"        1h ago   │   │
│  │ Sam Student completed "Real Numbers"                   3h ago   │   │
│  └─────────────────────────────────────────────────────────────────┘   │
```

---

## Dashboard — Teacher

```
│  Welcome back, Taylor Teacher                                           │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐     │
│  │   My Courses     │  │  Total Students  │  │   My Classes     │     │
│  │       3          │  │       28         │  │       2          │     │
│  │  2 published     │  │  across all      │  │  Math + Science  │     │
│  └──────────────────┘  └──────────────────┘  └──────────────────┘     │
│                                                                         │
│  Quick Actions                                                          │
│  [ + New Course ]  [ View Assignments ]  [ Grade Submissions ]         │
│                                                                         │
│  My Courses (recent)                                                    │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ Introduction to Mathematics   [Published]   28 enrolled         │   │
│  │ Algebra Fundamentals          [Draft]        0 enrolled         │   │
│  └─────────────────────────────────────────────────────────────────┘   │
```

---

## Dashboard — Student

```
│  Welcome back, Sam Student                                              │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐     │
│  │ Courses Enrolled │  │Lessons Completed │  │  Due This Week   │     │
│  │       2          │  │       5          │  │  1 assignment    │     │
│  └──────────────────┘  └──────────────────┘  └──────────────────┘     │
│                                                                         │
│  Continue Learning                                                      │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ Introduction to Mathematics          ████████░░  80% complete   │   │
│  │ [Continue →]                                                     │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  Upcoming Assignments                                                   │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ Problem Set 3 — Algebra        Due: 26 Aug 2026   [Open]        │   │
│  └─────────────────────────────────────────────────────────────────┘   │
```

---

## Dashboard — Guardian

```
│  Welcome back, Grace Guardian                                           │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  My Students                                                            │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ Sam Student · Grade 10                                          │   │
│  │ Courses enrolled: 2   Lessons completed: 5   Avg score: 87%    │   │
│  │ [View Progress]                                                  │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  Recent Activity                                                        │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ Sam completed "Number Sets Quiz"  score: 2/2  (100%)  3h ago    │   │
│  │ Sam enrolled in "Introduction to Mathematics"         1d ago    │   │
│  └─────────────────────────────────────────────────────────────────┘   │
```

