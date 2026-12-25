# Dashboard

## Overview

After signing in, you land on `/dashboard` — your home screen. Content varies by your edu role.

```
┌──────────────────────────────────────────────────────────┐
│  Welcome back, Taylor Teacher                            │
│  Demo School · Monday, 24 Aug 2026                       │
├──────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐      │
│  │  Courses    │  │  Students   │  │  Classes    │      │
│  │      4      │  │     28      │  │      3      │      │
│  │  published  │  │  enrolled   │  │  active     │      │
│  └─────────────┘  └─────────────┘  └─────────────┘      │
│                                                          │
│  Quick Actions                                           │
│  [ + New Course ]  [ + Add Student ]  [ View Reports ]   │
└──────────────────────────────────────────────────────────┘
```

---

## Stat Cards

Each card shows a live count pulled from your tenant's data:

| Role | Cards shown |
|---|---|
| **Institution Admin** | Total users, Active courses, Classes, Modules installed |
| **Teacher** | My courses, Students enrolled across my courses, My classes |
| **Student** | Courses enrolled, Lessons completed, Assignments pending |
| **Guardian** | Students under guardianship, Recent activity |

Clicking a stat card navigates to the corresponding section.

---

## Quick Actions

Buttons in the Quick Actions bar let you jump straight to common tasks:

- **+ New Course** — opens the course creation form (teachers and admins only)
- **+ Add Student** — opens the Add Student modal (admins and teachers)
- **View Reports** — navigates to the Reports section (if module is installed)

---

## Recent Activity

Below the stat cards is a feed of recent activity in your tenant — new enrollments, lesson completions, course publications. This updates in real time when the Notifications module is active.

---

## No Edu Role Assigned

If you see this banner:

> *"Your account has no education role yet. Ask an admin to assign you a Teacher or Student role."*

Your account exists but has not been assigned an edu role. Contact your institution admin to assign the appropriate role. See [Getting Started → Note for admins](01-getting-started.md).

