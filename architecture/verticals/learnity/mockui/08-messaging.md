# MockUI — Messaging Module *(Planned)*

> Module: `edu-messaging`

> **Shipped today:** the **Announcements → in-app notifications** flow below (the
> chat/DM mockups further down remain planned). Reachable in the dashboard sidebar
> under **Announcements** → `/dashboard/announcements`, plus the header **bell**.

---

## Announcements & Notifications *(As-Built)*

One page (`/dashboard/announcements`) renders different panels by role:

```
│  Announcements                                                          │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ┌─ Manage categories ──────────────── (admin only) ────────────────┐  │
│  │  [ New category name          ] [ Description        ] [ Create ] │  │
│  │  • General Announcements                                          │  │
│  │  • Exam Schedule                                                  │  │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│  ┌─ Post an announcement ───────────── (admin + teacher) ───────────┐  │
│  │  Category [ ▼ General Announcements ]                             │  │
│  │  Title    [ Welcome to the new term!            ]                │  │
│  │  Message  [ Classes begin Monday...             ]                │  │
│  │                                              [ Post announcement ]│  │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│  ┌─ My subscriptions ───────────────── (students) ──────────────────┐  │
│  │  [x] General Announcements     [ ] Exam Schedule                 │  │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│  Recent announcements                                                   │
│  📢 Welcome to the new term!  · General Announcements · 27 Aug 2026     │
│     Classes begin Monday. Check here for school-wide updates.           │
```

### Who sees what

| Panel | Who | Gated by |
|---|---|---|
| **Manage categories** (create/list) | institution admin (+ owner/admin) | `edu:announcement:manage-categories` |
| **Post an announcement** | admin + teacher | `edu:announcement:post` |
| **My subscriptions** (opt-in toggles) | students (anyone who can't post) | none — self-serve |

### How an admin adds an announcement **category**

1. Sign in as an institution admin (demo: `admin@demo.school` / `Demo@1234`).
2. Sidebar → **Announcements** (`/dashboard/announcements`).
3. In the **Manage categories** panel (visible only with
   `edu:announcement:manage-categories`), enter a name (+ optional description) and
   click **Create**. Teachers and students do **not** see this panel.

### How the flow connects

1. Admin creates a category → teachers can now post into it.
2. A student opens the page and **subscribes** (opt-in) to categories of interest.
3. A teacher/admin **posts** an announcement into a category.
4. Every subscriber gets an in-app **notification**; the header **bell** shows an
   unread dot. Clicking an item opens `/dashboard/announcements` and marks it read;
   **Mark all read** clears the badge.

> There is no email on this path — notifications are in-app only.

---

## Messaging Layout *(Planned — chat/DM)*

```
│  Messaging                                                              │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ┌──────────────────────┬────────────────────────────────────────────┐ │
│  │  CHANNELS            │  # math-grade-10                           │ │
│  │                      │  ─────────────────────────────────────   │ │
│  │  Channels            │                                            │ │
│  │  # general           │  [TT]  Taylor Teacher  ·  10:32 AM        │ │
│  │  # math-grade-10  ←  │  Don't forget: quiz tomorrow covers       │ │
│  │  # science           │  Unit 1 — Real Numbers. Review pages      │ │
│  │                      │  12–25 in the textbook.                   │ │
│  │  Direct Messages     │                                            │ │
│  │  ● Sam Student       │  [SS]  Sam Student  ·  10:45 AM           │ │
│  │  ○ Jane Doe          │  Thanks! Will the quiz be online or        │ │
│  │                      │  on paper?                                │ │
│  │  Announcements       │                                            │ │
│  │  📣 All School       │  [TT]  Taylor Teacher  ·  10:47 AM        │ │
│  │  📣 Math Dept        │  Online, through the Assessments module.  │ │
│  │                      │  You'll find it under Assessments after   │ │
│  │  [ + New Channel ]   │  9 AM tomorrow.                           │ │
│  │                      │  ──────────────────────────────────────  │ │
│  │                      │  [ Type a message...        ] [ Send ]    │ │
│  └──────────────────────┴────────────────────────────────────────────┘ │
```

---

## Create Channel

```
┌──────────────────────────────────────────────────┐
│  New Channel                                  [×] │
├──────────────────────────────────────────────────┤
│  Channel name *                                  │
│  [ physics-grade-11                   ]          │
│                                                  │
│  Description (optional)                          │
│  [ Discussion for Physics Grade 11   ]           │
│                                                  │
│  Visibility                                      │
│  (●) Public — anyone in the tenant can join     │
│  (○) Private — invite only                      │
│                                                  │
│  [ Cancel ]                   [ Create Channel ] │
└──────────────────────────────────────────────────┘
```

---

## Announcements

```
│  Messaging / Announcements                     [ + New Announcement ]  │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  📣 All School  ─────────────────────────────────────────────────────  │
│                                                                         │
│  [AA]  Alex Admin  ·  23 Aug 2026                                      │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │ 📢 School Holiday — 26 August                                  │    │
│  │                                                                │    │
│  │ Reminder that 26 August 2026 is a public holiday.              │    │
│  │ All live classes scheduled for that day have been rescheduled. │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                         │
│  [TT]  Taylor Teacher  ·  22 Aug 2026                                  │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │ 📢 Quiz Tomorrow — Unit 1                                      │    │
│  │                                                                │    │
│  │ Chapter 1 assessment is scheduled for 23 Aug at 9:00 AM.       │    │
│  └────────────────────────────────────────────────────────────────┘    │
```

---

## New Announcement Modal

```
┌──────────────────────────────────────────────────────────┐
│  New Announcement                                     [×] │
├──────────────────────────────────────────────────────────┤
│  Title *                                                 │
│  [ School Holiday — 26 August                 ]          │
│                                                          │
│  Message *                                               │
│  [ Reminder that 26 August 2026 is a public   ]          │
│  [ holiday...                                 ]          │
│                                                          │
│  Send to *                                               │
│  (●) All School                                          │
│  (○) Specific Class  [ ▼ Math Grade 10  ]                │
│  (○) Specific Course [ ▼ Intro to Math  ]                │
│                                                          │
│  Attachment (optional)                                   │
│  [ + Attach file ]                                       │
│                                                          │
│  [ Cancel ]                    [ Publish Announcement ]  │
└──────────────────────────────────────────────────────────┘
```

---

## Direct Messages

```
│  Messaging / Sam Student                                                │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │                                   Sam Student  ·  Yesterday    │    │
│  │                 Hi, I'm having trouble with Question 7.  [SS]  │    │
│  │                                                                │    │
│  │  Taylor Teacher  ·  Yesterday                                  │    │
│  │  [TT]  Sure! Which part are you stuck on?                      │    │
│  │                                                                │    │
│  │                                   Sam Student  ·  Yesterday    │    │
│  │              The bit about irrational numbers on a line. [SS]  │    │
│  │                                                                │    │
│  │  Taylor Teacher  ·  10:03 AM                                   │    │
│  │  [TT]  Think of it as: rational numbers are fractions,         │    │
│  │        irrational ones aren't. √2 ≈ 1.414... forever.         │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                         │
│  [ Type a message...                                    ] [ Send ]     │
```

