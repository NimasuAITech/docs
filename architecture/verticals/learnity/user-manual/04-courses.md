# Courses

> **Module required:** `edu-courses` must be installed. If the Courses link is missing from the sidebar, ask your admin to install it.

---

## Course List

**Path:** `/dashboard/courses`

What you see depends on your role:

| Role | What's shown |
|---|---|
| **Teacher / Admin** | All courses you created (draft + published) with status badges |
| **Student** | Enrolled courses at top, then published catalog below with Enroll buttons |

```
┌────────────────────────────────────────────────────────┐
│  Courses                           [ + New Course ]    │
├────────────────────────────────────────────────────────┤
│  My Courses                                            │
│  ┌──────────────────────────────────────────────────┐  │
│  │ Introduction to Mathematics          [Published] │  │
│  │ A comprehensive intro for Grade 10               │  │
│  │ [Edit]  [View]                                   │  │
│  └──────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────┐  │
│  │ Algebra Fundamentals                   [Draft]   │  │
│  │ [Edit]  [View]                                   │  │
│  └──────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────┘
```

---

## Creating a Course (Teacher)

1. Click **+ New Course**
2. Enter:
   - Title (required)
   - Description (optional)
3. Click **Create Course**

You are redirected to the course builder for the new (draft) course.

---

## Course Builder

**Path:** `/dashboard/courses/[id]/edit`

The builder has two panels:

```
┌───────────────────┬───────────────────────────────────┐
│  SECTIONS         │  LESSON EDITOR                    │
│                   │                                   │
│  ▼ Unit 1: Nums   │  Real Numbers  [rich_text]        │
│    → Real Numbers │                                   │
│    + Number Quiz  │  ┌───────────────────────────┐   │
│  ▼ Unit 2: Algebra│  │ Lesson content (textarea) │   │
│    + Variables    │  │                           │   │
│                   │  └───────────────────────────┘   │
│  [ + Add Section ]│                [ Save Changes ]  │
├───────────────────┴───────────────────────────────────┤
│  [ Publish Course ]  /  [ Archive ]                   │
└───────────────────────────────────────────────────────┘
```

### Left panel — Section and Lesson Tree

- Click a **section title** to expand/collapse its lessons
- Click **+ Add Lesson** inside a section to add a new lesson inline — choose type:
  - **Rich Text** — text/markdown content area
  - **PDF** — file upload (stored via File Service)
  - **Video** — file upload to cloud storage (shows player when processed)
  - **Quiz** — MCQ question builder
- Click **+ Add Section** at the bottom to create a new section

### Right panel — Lesson Editor

Clicking a lesson in the left panel opens it in the right panel. The editor adapts to lesson type:

**Rich Text**

A textarea where you write lesson content. HTML formatting is preserved. Click **Save Changes** to persist.

**PDF**

Click **Upload PDF** to pick a file. Once uploaded, the filename is shown with a **Remove** button. Students will see an embedded PDF viewer.

**Video**

Click **Upload Video** to pick an MP4 file. In development, a stub URL is returned. In production, the file is processed by Mux and a player appears once the `muxPlaybackId` is available.

**Quiz (MCQ)**

```
Question 1:
  Which is an irrational number?
  ○ 3/4    ● √2    ○ 0.5    ○ −7   ← click radio to set correct answer
  [ Remove question ]

[ + Add Question ]
```

- Click **+ Add Question** to add a blank question
- Type the question text and up to 4 answer options
- Click the radio button next to the correct answer
- Click **Save** to persist the quiz config

### Free Preview Toggle

Each lesson has a **Free Preview** checkbox. When enabled, students can view that lesson before enrolling.

### Publishing

- Click **Publish Course** to make it visible to students
- Click **Archive** to hide a published course from the catalog
- Course status badge updates immediately

---

## Course Player (Student)

**Path:** `/dashboard/courses/[id]/learn`

```
┌──────────────────┬─────────────────────────────────┐
│  LESSONS         │  LESSON CONTENT                 │
│                  │                                 │
│  Unit 1          │  Real Numbers and Properties    │
│  ✓ Real Numbers  │                                 │
│  → Number Quiz   │  Real numbers include all       │
│  Unit 2          │  rational and irrational...     │
│    Variables     │                                 │
│                  │                     [ ✓ Done ]  │
└──────────────────┴─────────────────────────────────┘
```

- **✓** — lesson completed
- **→** — current lesson
- Blank — not yet started

Click a lesson in the left sidebar to jump to it.

### Completing a Lesson

Click **Mark Complete** (or **Done**) at the bottom of the lesson. The sidebar updates immediately and the next lesson is highlighted.

### Taking a Quiz

For quiz-type lessons, answer each MCQ question and click **Submit Quiz**. Your score is shown immediately. The lesson is auto-marked complete on submission.

---

## Enrolling in a Course

Students see published courses in the course catalog at `/dashboard/courses`. Click a course to open its detail page, then click **Enroll**. You are redirected directly to the course player to begin learning.

