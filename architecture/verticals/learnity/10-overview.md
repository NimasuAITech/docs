# Education Vertical — Overview

## Context

The Education vertical is a set of 7 installable modules that sit on the platform core. It supports all institution types: K-12 schools, higher education, tutoring/coaching centers, and corporate L&D. Institution type is a per-tenant config field that adjusts which roles and UI labels are surfaced — no separate code paths per type.

Platform core (auth, file service, AI gateway, payments, notifications, audit) is assumed complete before building this vertical.

---

## Module Dependency Graph

```mermaid
graph TD
    People["edu-people<br/>Students · Teachers · Guardians<br/>Classes · Enrollment"]

    People --> Courses["edu-courses<br/>Course Builder · Lessons<br/>Progress Tracking"]
    People --> Messaging["edu-messaging<br/>DMs · Discussions<br/>Announcements · Ably"]

    Courses --> Assignments["edu-assignments<br/>Homework · Rubrics<br/>Grade Book"]
    Courses --> Assessments["edu-assessments<br/>Question Bank · Exams<br/>Proctoring"]
    Courses --> Live["edu-live<br/>100ms WebRTC<br/>Recordings · Attendance"]

    Assignments --> Reports["edu-reports<br/>Snapshots · PDF/CSV<br/>AI Summaries"]
    Assessments --> Reports
    Live --> Reports
    People --> Reports

    style People fill:#e8f4f8
    style Reports fill:#f8e8e8
```

**Install order**: `edu-people` first, then `edu-courses`, then anything else. `edu-reports` depends on all other modules.

---

## Platform Dependencies

```mermaid
graph LR
    subgraph "Platform Core (required)"
        FS["file-service<br/>(videos, attachments,<br/>certificates)"]
        AI["ai-gateway<br/>(grading suggestions,<br/>quiz gen, chatbot)"]
        Notif["notifications<br/>(email, in-app bells)"]
        Audit["audit<br/>(all edu events logged)"]
    end

    subgraph "Education Vertical"
        EP["edu-people"]
        EC["edu-courses"]
        EA["edu-assignments"]
        EAs["edu-assessments"]
        EL["edu-live"]
        EM["edu-messaging"]
        ER["edu-reports"]
    end

    FS --> EC
    FS --> EA
    FS --> EAs
    FS --> EL
    AI --> EA
    AI --> EAs
    AI --> ER
    Notif --> EM
    Notif --> EL
    Audit --> EP
```

---

## Additional Technology

| Technology | Purpose |
|---|---|
| **100ms.live** | Managed WebRTC for live classes. No self-hosting. One platform account shared across all tenants. Per-minute billing. Native recording. TypeScript SDK. |
| **Ably** | Managed WebSocket pub/sub for real-time message delivery and notification push. Channel-based model. Free tier covers early stage. |
| **Tiptap** | Rich text editor used everywhere: lessons, assignments, feedback, messages. ProseMirror-based, TypeScript-native, Tiptap JSON stored in DB. |
| **@dnd-kit/core** | Drag-and-drop for course section and lesson ordering. |
| **mux-player-react** | HLS video playback component for Mux-processed lesson videos and live class recordings. |
| **react-pdf** | PDF generation for certificates and report exports. |

---

## Where Learnity lives in the multi-repo layout

Learnity is its own independent repo — sibling to `platform/` — with its own `apps/web`,
`apps/mobile`, `packages/api-client`, and per-module packages under `src/modules/edu-*`:

```
learnity/
├── apps/
│   ├── web/                # Next.js 14 App Router — tenant product on :3000
│   └── mobile/             # Expo 51 (React Native) — iOS + Android edu client on :8081
├── packages/
│   └── api-client/         # @nimasu/api-client — typed React Query hooks (useCourses, useAssignments, …)
├── src/
│   ├── modules/
│   │   ├── edu-shared/      # can() permission function, edu role resolver, shared types
│   │   ├── edu-people/      # Students, teachers, guardians, classes, enrollment
│   │   ├── edu-courses/     # Course builder, sections, lessons, progress tracking
│   │   ├── edu-assignments/ # Homework, rubrics, submissions, grade book
│   │   ├── edu-assessments/ # Question bank, exams, proctoring, results
│   │   ├── edu-live/        # Live class scheduling, 100ms integration, recordings
│   │   ├── edu-messaging/   # Async threads, DMs, announcements, Ably real-time
│   │   └── edu-reports/     # Snapshots, PDF/CSV export, AI summaries
│   ├── db/                  # @nimasu/edu-db — schema + drizzle migrations + seed
│   ├── ui/                  # shared dashboard UI (LearnityDashboard, DashboardHome)
│   └── index.ts             # @nimasu/learnity aggregator
├── tooling/                 # ESLint, TypeScript, Tailwind, tsup, vertical-config configs
├── learnity.vertical.json
└── package.json             # pnpm.overrides → file:../platform/... + workspace-local api-client
```

Each `src/modules/edu-*` package implements `ModuleManifest` and exports its page UI from
`src/ui/`. The vertical's `apps/web` and `apps/mobile` are both thin hosts — they resolve
auth/tenant and delegate rendering to module UI.

---

## Institution Type Handling

```mermaid
flowchart TD
    Tenant["tenant.metadata.institution_type"] --> K12["k12"]
    Tenant --> HE["higher_ed"]
    Tenant --> Tutoring["tutoring"]
    Tenant --> Corp["corporate"]

    K12 --> |"Shows guardian features<br/>Role label: Teacher"| UI
    HE --> |"Hides guardian<br/>Role label: Faculty"| UI
    Tutoring --> |"Optional guardian<br/>Role label: Tutor"| UI
    Corp --> |"Shows manager role<br/>Role label: Instructor"| UI

    UI["UI layer reads institution_type<br/>from TenantContext — no separate<br/>module variants or schemas"]
```

Institution type is stored in `tenants.metadata.institution_type`. No separate database schemas or module variants per institution type.

