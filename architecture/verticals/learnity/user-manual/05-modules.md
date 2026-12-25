# Modules

> **Who can manage modules:** Institution Admin only.

---

## What Are Modules?

Modules are feature bundles that extend the platform. Installing a module activates its sidebar links, API routes, and data models for your tenant. Uninstalling it hides all of that without deleting any data.

---

## Installed Modules Page

**Path:** `/dashboard/modules`

```
┌──────────────────────────────────────────────────────┐
│  Modules                                             │
├──────────────────────────────────────────────────────┤
│  Platform                                            │
│  ┌────────────────┐  ┌────────────────┐              │
│  │ Branding  [✓] │  │ File Service [✓]│              │
│  └────────────────┘  └────────────────┘              │
│  ┌────────────────┐  ┌────────────────┐              │
│  │ Notifications  │  │ AI Gateway [✓] │              │
│  │     [✓]        │  │               │              │
│  └────────────────┘  └────────────────┘              │
│                                                      │
│  Education                                           │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────┐ │
│  │ People  [✓] │  │ Courses  [✓] │  │Assignments │ │
│  └──────────────┘  └──────────────┘  └────────────┘ │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────┐ │
│  │Assessments   │  │ Live Classes │  │ Messaging  │ │
│  └──────────────┘  └──────────────┘  └────────────┘ │
│  ┌──────────────┐                                    │
│  │  Reports     │                                    │
│  └──────────────┘                                    │
└──────────────────────────────────────────────────────┘
```

**[✓]** — installed and active

---

## Installing a Module

> For the demo tenant, all modules are pre-installed by the seed script.

1. Navigate to **Modules** in the sidebar
2. Click the module card you want to install
3. Click **Install** in the confirmation dialog
4. The sidebar updates immediately — new navigation links appear

---

## Uninstalling a Module

1. Click the active module card (showing ✓)
2. Click **Uninstall**
3. Sidebar links for that module are hidden; data is preserved

---

## Module Reference

### Platform Modules

| Module | What it enables |
|---|---|
| **Branding** | Custom logo, primary color, custom CSS |
| **File Service** | File uploads for course PDFs, videos, and attachments |
| **Notifications** | In-app notifications, email digests |
| **AI Gateway** | AI-assisted features (lesson generation, grading hints) |
| **Payments** | Stripe billing integration, course purchase flow |

### Education Modules

| Module | What it enables |
|---|---|
| **edu-people** | Students, teachers, classes, guardian management |
| **edu-courses** | Course builder, student player, progress tracking |
| **edu-assignments** | Assignments, submissions, grading workflow |
| **edu-assessments** | Exam builder, question bank, auto-grading |
| **edu-live** | Live classes via 100ms (video conferencing) |
| **edu-messaging** | Channels, direct messaging, announcements → in-app notifications |
| **edu-reports** | Analytics, attendance, performance dashboards |

> **Announcements & notifications.** Admins create announcement *categories* under
> **Announcements** (`/dashboard/announcements`); teachers/admins post into a
> category; students opt-in **subscribe** and receive posts as in-app
> notifications via the header **bell**. Step-by-step:
> [MockUI — Messaging](../mockui/08-messaging.md#announcements--notifications-as-built).

---

## Module Dependencies

Some modules require others to be installed first:

- **edu-assignments**, **edu-assessments**, **edu-live**, **edu-messaging**, **edu-reports** all require **edu-courses** and **edu-people**
- **AI Gateway** is a standalone platform module; AI features within edu modules activate when both `ai-gateway` and the respective edu module are installed

The installer enforces these dependencies and will prompt you if a prerequisite is missing.

