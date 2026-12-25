# Education Vertical — Architectural Trade-offs

## Summary Table

| Decision | Chose | Gave Up | Revisit When |
|---|---|---|---|
| Live video | 100ms (managed) | Jitsi self-hosted (cheaper at scale) | Monthly 100ms bill > $200 |
| Real-time messaging | Ably (managed) | Socket.io on a persistent server | Ably bill > $200/month |
| Exam enforcement | Client timer + server expiry check | Full server-side streaming | High-stakes national/certification exams |
| Report freshness | Nightly snapshots + denormalized table | Live aggregation JOIN queries | Reports must be real-time AND Neon on dedicated plan |
| Gradebook | Denormalized `edu_gradebook_entries` + reconciliation cron | Live weighted average JOIN at query time | Reconciliation cron starts missing grades at scale |
| Quiz system | Separate inline quiz config + formal question bank | Single unified question source | Teachers want to reuse lesson quizzes in formal exams |
| Guardian access | Auto-enrolled read-only on `edu.student.enrolled` | Approval workflow per guardian invite | Institutions require guardian identity verification |
| Institution type | Metadata field + UI branching | Separate module variants per type | Types diverge so significantly they can't share a single UI |
| Permission model | Single `can()` in `edu-shared` | Per-module RBAC middleware | `can()` exceeds ~300 lines / circular imports emerge |
| Rich text | Tiptap (non-collaborative) everywhere | Yjs + real-time co-editing | Teachers need to co-author lessons simultaneously |

---

## Decision: Live Video Technology

```mermaid
graph LR
    subgraph "Chose: 100ms"
        HMS_P["✓ Zero infrastructure<br/>✓ TypeScript SDK<br/>✓ Native recording<br/>✓ Per-minute billing"]
        HMS_C["✗ $200/mo trigger point<br/>✗ Vendor lock-in"]
    end
    subgraph "Rejected: Jitsi"
        J_P["✓ Open source<br/>✓ Cheaper at high volume"]
        J_C["✗ Persistent VPS needed<br/>✗ No TypeScript SDK<br/>✗ Recording setup complexity<br/>✗ Ops burden for solo dev"]
    end
```

Jitsi requires a persistent server process (XMPP + Jitsi Videobridge) — incompatible with a serverless-first solo-developer constraint.

---

## Decision: Real-Time Messaging

```mermaid
graph LR
    subgraph "Chose: Ably"
        A_P["✓ Managed WebSocket<br/>✓ Channel-based model<br/>✓ DB is always source of truth<br/>✓ Free tier covers early stage"]
        A_C["✗ $200/mo trigger point<br/>✗ Ably downtime = delayed delivery"]
    end
    subgraph "Rejected: Socket.io"
        S_P["✓ More control<br/>✓ No third-party dependency"]
        S_C["✗ Needs persistent Node.js process<br/>✗ Not viable on Vercel serverless<br/>✗ Requires separate deployment (Railway/Fly)<br/>✗ Sticky sessions complexity"]
    end
```

If Ably goes down, messages are still written to DB and visible on next page load — no message loss, just delayed real-time delivery.

---

## Decision: Exam Enforcement

```mermaid
flowchart LR
    subgraph "Chose"
        CE["Client-side countdown timer<br/>+ server checks time_limit_expires_at<br/>on submission"]
    end
    subgraph "Rejected"
        SE["Full server-side streaming:<br/>questions revealed one-at-a-time<br/>from server, no re-open"]
    end
    CE --> CT["✓ Good UX on flaky connections<br/>✓ Simple to build<br/>✓ Sufficient for K-12/tutoring/corporate"]
    SE --> ST["✓ Cryptographic enforcement<br/>✗ Complex to build<br/>✗ Poor UX on poor connectivity<br/>✗ Not needed for current use cases"]
```

Proctoring events table (tab-switch, focus-loss) adds deterrence without server-side streaming complexity. Revisit when national/certification exam use cases arise.

---

## Decision: Report Freshness

Nightly snapshot cron → `edu_report_snapshots` table decouples read from compute. The alternative — real-time `JOIN` aggregation across `edu_lesson_progress`, `edu_submissions`, `edu_exam_attempts`, `edu_gradebook_entries` — is expensive on OLTP tables at scale. Snapshot is 24h stale but acceptable for institutional progress reviews.

```mermaid
flowchart TD
    subgraph "Chose: Nightly Snapshots"
        Cron["Inngest cron<br/>nightly"] --> Compute["Aggregate metrics<br/>(expensive but off-peak)"]
        Compute --> Snapshot["edu_report_snapshots<br/>(pre-computed JSONB)"]
        Snapshot --> ReportPage["Report page loads instantly<br/>< 100ms query"]
    end
    subgraph "Rejected: Live Aggregation"
        RP2["Report page loads"] --> Join["Multi-table JOIN<br/>at query time"]
        Join --> Slow["Slow + expensive<br/>on OLTP tables"]
    end
```

---

## Decision: Two Quiz Systems

| System | Use Case | Storage |
|---|---|---|
| Inline quiz config (`edu_lessons.quiz_config` JSONB) | Quick knowledge checks in lesson flow | Inside lesson row |
| Question bank (`edu_question_bank`) | Formal exams, reusable across courses | Separate table |

Teachers build informal lesson checks quickly without polluting the formal question bank. The trade-off is duplication — a teacher wanting to reuse a lesson quiz question must re-enter it in the bank. Acceptable until reuse becomes a common workflow.

---

## Decision: Guardian Auto-Enrollment

Auto-enrollment into announcement channels on `edu.student.enrolled` ensures parents have immediate access without any manual action from the school admin. The risk — a guardian accessing channels without an explicit approval step — is acceptable for K-12 and tutoring contexts where the school controls who is marked as a guardian in the system.

Revisit if institutions need: guardian identity verification, approval-before-access workflows, or guardian-initiated access requests.

---

## Decision: Institution Type as Metadata

A single `institution_type` field on the tenant drives UI label changes and feature visibility. Far simpler than maintaining separate module forks per institution type. The risk is that K-12 and corporate L&D eventually need such different workflows that a single UI with branching becomes unmaintainable. At early stage, one codebase + configuration flag is the right trade-off.

---

## Decision: Single `can()` Function

All 7 edu modules import from `edu-shared/permissions.ts`. Single point of truth — no permission logic scattered across module boundaries. Organized into per-module sections (e.g., `canPeople()`, `canCourses()`) called by the top-level `can()`. Split into per-module files only if function exceeds ~300 lines or circular imports emerge.

---

## Decision: Tiptap Without Collaboration

Tiptap + Yjs enables real-time co-editing but requires a WebSocket persistence layer (e.g., Hocuspocus server) — another stateful service to run. Single-author editing (last-write-wins on save) is sufficient for current use cases. Tiptap JSON is already the storage format, so adding Yjs collaboration later does not require a data migration.

