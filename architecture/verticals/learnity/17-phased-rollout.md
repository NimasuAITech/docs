# Education Vertical — Phased Build Plan

Assumes platform core (P0) is complete and all platform modules are operational.

---

## Timeline Overview

```mermaid
gantt
    title Education Vertical Build Timeline
    dateFormat YYYY-MM-DD
    axisFormat Week %W

    section Edu P0 — Foundation (2w)
    Schema + Permissions    :ep0, 2024-03-01, 2w

    section Edu P1 — People + Courses (4w)
    People module           :ep1a, after ep0, 2w
    Courses module          :ep1b, after ep1a, 2w

    section Edu P2 — Assignments + Video (4w)
    Assignments + Grading   :ep2a, after ep1b, 2w
    Video lessons           :ep2b, after ep2a, 1w
    Announcements           :ep2c, after ep2b, 0.5w

    section Edu P3 — Exams + Live (5w)
    Exams + Question Bank   :ep3a, after ep2c, 3w
    Live Classes 100ms      :ep3b, after ep3a, 2w

    section Edu P4 — Messaging + Reports (4w)
    Full Messaging          :ep4a, after ep3b, 1.5w
    Reports + PDF/CSV       :ep4b, after ep4a, 2w
    AI Chatbot              :ep4c, after ep4b, 0.5w

    section Edu P5 — Corporate + Polish (3w)
    Corporate L&D           :ep5, after ep4c, 3w
```

---

## Edu Phase 0 — Foundation (2 weeks, ~20h)

**Goal**: Schema, permissions, and module shells. No user-visible UI.

- All 7 `ModuleManifest` files created and registered (shell only — no UI routes yet)
- All Drizzle schema files + migration run (~35 tables)
- `edu_role_assignments` table live with RLS enabled
- Central `can(user, action, resource)` in `edu-shared/permissions.ts`:
  - Full implementation covering all 7 modules
  - ~80% test coverage before moving to Phase 1
- Institution type config wired into tenant metadata
- Lint rule: any import of `db` outside `withTenant()` is a compile error

**Risk**: High — all subsequent phases depend on permissions being correct. Do not rush this phase.

---

## Edu Phase 1 — People + Courses (4 weeks, ~60h)

**Goal**: Teachers can build text/PDF courses. Students can enroll and track progress.

### People (2 weeks)
- Student / teacher / guardian profile CRUD pages
- Class creation and membership management UI
- Guardian ↔ student linking with email invite
- Route guards using `can()` on all pages and API routes

### Courses (2 weeks)
- Course CRUD (draft → publish → archive lifecycle)
- Section + lesson structure with dnd-kit drag ordering
- Lesson types: rich text (Tiptap) + PDF upload (file service)
- Self-paced course player: lesson list sidebar + content area
- Lesson progress tracking (`edu_lesson_progress` upsert)
- Prerequisite validation on enrollment

**Milestone**: Teacher builds a text/PDF course. Student enrolls and tracks progress through lessons.

---

## Edu Phase 2 — Assignments + Video + Announcements (4 weeks, ~55h)

**Goal**: Full assignment and grading workflow. Video lessons. Announcement channels.

### Assignments (2.5 weeks)
- Assignment creation: Tiptap instructions, rubric builder, due date, late policy
- File attachments via file service (R2)
- Student submission UI: text editor + file upload
- Teacher grading UI: score, Tiptap feedback, rubric criterion scoring
- Late submission enforcement server-side
- Grade book: weighted categories, per-student per-course view
- AI grading suggestion button (platform AI gateway, claude-3-5-haiku)

### Video Lessons (1 week)
- Mux upload via file service in lesson editor
- `mux-player-react` playback in course player
- Progress tracking: 90% watched → mark lesson complete

### Announcements (0.5 week)
- Announcement channel auto-created on course publish
- Ably real-time delivery + Inngest fanout for offline members

**Milestone**: Full assignment + grading workflow. Announcements live.

---

## Edu Phase 3 — Exams + Live Classes (5 weeks, ~65h)

**Goal**: Full exam workflow with auto-grading. Live classes with attendance and recordings.

### Exams (3 weeks)
- Question bank UI: create/edit MCQ, T/F, fill-blank, short-answer, essay
- Exam builder: pick questions, timer, shuffle, pass score
- Student exam UI: countdown timer, question nav, auto-save, submit
- Server-side auto-grading for objective question types
- Manual grading queue for essay + short-answer
- Proctoring: tab-switch + focus-loss events → `edu_proctoring_events`
- Results view (student: own; teacher: all + per-question analytics)
- AI quiz generation from lesson (Inngest async, claude-3-5-sonnet)

### Live Classes (2 weeks)
- 100ms account + roles configured
- Session scheduling form
- Host + student join token flow (100ms Management API)
- 100ms webhook handler: session lifecycle, peer join/leave, recording.success
- Attendance auto-marking
- Inngest job: download recording → R2 upload
- Recording playback page (R2 signed URL)
- Ephemeral live chat via Ably

**Milestone**: Full exam workflow with auto-grading + proctoring. Live classes with attendance and recordings.

---

## Edu Phase 4 — Messaging + Reports + AI Chatbot (4 weeks, ~50h)

**Goal**: Full feature parity for K-12 and tutoring use cases.

### Full Messaging (1.5 weeks)
- Discussion boards per course (threaded replies)
- Direct messages (1:1, permission-gated)
- Guardian read-only enforcement
- Unread count badges (Ably + DB `last_read_message_id`)

### Reports (2 weeks)
- Student progress report page
- Teacher class summary page
- Institution overview (admin only, from snapshots)
- PDF export (react-pdf, async Inngest → R2)
- CSV export (server-side streaming)
- Nightly snapshot refresh Inngest cron
- AI report narrative (claude-3-haiku, stored in `snapshot_data.narrative`)
- Weekly parent email digest (Inngest cron + Resend + AI narrative)

### Student AI Chatbot (0.5 week)
- "Ask AI" panel in lesson player and assignment page
- Streaming SSE response via platform AI gateway
- Upstash Redis rate limiter: 20 queries/student/day/tenant

**Milestone**: Full feature parity for K-12 and tutoring use cases.

---

## Edu Phase 5 — Corporate L&D + Polish (3 weeks, ~30h)

- Manager role + team report views
- Course completion certificates (react-pdf → R2)
- Scheduled (cohort-based) course mode enforcement
- Mux HLS playback for recordings (upgrade from R2 direct download)
- Multi-language UI strings (next-intl)
- Accessibility pass: ARIA labels on exam timer, keyboard nav in exam UI, live regions for chat
- Redis caching for hot report snapshots (TTL 1h)

---

## Effort Summary

| Phase | Scope | Effort | Cumulative |
|---|---|---|---|
| Edu P0 | Foundation, schema, permissions | ~20h | 20h |
| Edu P1 | People + Courses (text/PDF) | ~60h | 80h |
| Edu P2 | Assignments + Video + Announcements | ~55h | 135h |
| Edu P3 | Exams + Live Classes | ~65h | 200h |
| Edu P4 | Full Messaging + Reports + AI | ~50h | 250h |
| Edu P5 | Corporate L&D + Polish | ~30h | 280h |
| **Total** | | **~280h** | |

At 20h/week with AI assistance (~30–40% velocity boost on boilerplate): **~10–11 weeks of active development**.

