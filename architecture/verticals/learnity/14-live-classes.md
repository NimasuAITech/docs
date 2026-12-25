# Education Vertical — Live Classes (100ms Integration)

> **As-built vs. design target.** The 100ms webhook-driven lifecycle below is the
> full design target. What ships today is a teacher-created session + a **join
> placeholder** that records attendance directly, with HMS **guarded** so dev
> (stub credentials) never calls the 100ms API. See the next section.

---

## As-Built: Teacher-Created Live Class + Join Placeholder

**Create** (`POST /api/edu/live`, gated `edu:live:schedule`) →
`createLiveSessionWithFanOut()` in `verticals/learnity/edu-live/src/data.ts`:

1. `createLiveSession()` (`src/index.ts`) **inserts the `edu_live_sessions` row
   first** (`status:"scheduled"`), so the session exists even without HMS.
   `courseId` is optional.
2. HMS room creation is **best-effort**: only attempted when `hmsConfigured()` is
   true (both `HMS_APP_ACCESS_KEY` and `HMS_APP_SECRET` present **and** not the
   literal `"stub"`), wrapped in try/catch. On success the row is updated with
   `hms_room_id` (and `hms_room_code` when returned). In dev, HMS is skipped and
   the row keeps `hms_room_id = null` — **no throw, no 500**.
3. If `courseId` is set, fan-out selects active `edu_enrollments` students for the
   course and bulk-inserts `edu_notifications` (`type:"live_scheduled"`,
   `link_href:"/dashboard/live/<id>/join"`, `live_session_id`) — same `withTenant`
   tx. Written via `@nimasu/db/schema` directly to avoid a circular dep on
   `edu-messaging`.

**Join** (`POST /api/edu/live/[id]/join`, gated `edu:live:join`) →
`recordAttendance(tenantId, sessionId, studentId)`: upserts `edu_live_attendance`
`{status:"present", joined_at: now()}` via `onConflictDoUpdate` on the unique
`(tenant_id, session_id, student_id)`. It does **not** call `generateJoinToken` or
touch HMS. The UI is `LiveJoinPage` (`@nimasu/edu-live/ui`), a placeholder that
posts on mount and shows "You've joined (present)".

```mermaid
sequenceDiagram
    participant Teacher
    participant Student
    participant API as apps/web /api/edu/live
    participant Data as edu-live/src/data.ts
    participant DB as Postgres (withTenant)
    participant HMS as 100ms (prod only)

    Teacher->>API: POST /api/edu/live {title, scheduledAt, courseId?}
    Note over API: can(user,"edu:live:schedule")
    API->>Data: createLiveSessionWithFanOut(...)
    Data->>DB: INSERT edu_live_sessions {status:scheduled, hms_room_id:null}
    alt hmsConfigured() (prod)
        Data->>HMS: POST /rooms (best-effort, try/catch)
        HMS-->>Data: {id, code}
        Data->>DB: UPDATE hms_room_id (+ hms_room_code)
    end
    Data->>DB: SELECT active enrollments (if courseId)
    Data->>DB: bulk INSERT edu_notifications {type:live_scheduled}

    Student->>API: POST /api/edu/live/:id/join
    Note over API: can(user,"edu:live:join")
    API->>Data: recordAttendance(tenant,session,student)
    Data->>DB: UPSERT edu_live_attendance {status:present, joined_at}
    API-->>Student: {status:"present"}
```

**Why the insert-before-HMS reorder mattered:** the previous code called the HMS
API *before* the DB insert and also mis-assigned `hms_room_code = room.enabled`,
so dev (stub keys) threw and returned 500. The reorder + `hmsConfigured()` guard
makes create work in dev; the join placeholder avoids `generateJoinToken` (which
still throws when `hms_room_id` is null).

---

## Why 100ms

Managed WebRTC, no self-hosting. TypeScript SDK. Free tier covers early stage. Per-minute billing. Native recording. One platform account — tenants never see 100ms credentials. Tenant isolation via room naming convention (`tenant-{tenantId}-{sessionId}`).

---

## Session Lifecycle

```mermaid
sequenceDiagram
    participant Teacher
    participant API as Next.js API
    participant DB as Neon Postgres
    participant HMS as 100ms Management API
    participant Inngest
    participant Student

    Note over Teacher,Student: 1. Schedule

    Teacher->>API: POST /api/edu/live/sessions
    API->>HMS: POST /v2/rooms {name: "tenant-x-session-y"}
    HMS-->>API: {room_id, room_code}
    API->>DB: INSERT edu_live_sessions {hms_room_id, status: scheduled}
    API->>Inngest: emit edu.live.session.scheduled
    Inngest->>Inngest: schedule reminder 15min before

    Note over Teacher,Student: 2. Join (Teacher)

    Teacher->>API: GET /api/edu/live/sessions/:id/join-token
    API->>HMS: POST /v2/auth-token {role: "edu-host"}
    HMS-->>API: JWT token (24h valid)
    API->>DB: UPSERT edu_live_session_participants {join_token}
    API-->>Teacher: token
    Teacher->>Teacher: hmsActions.join({authToken, userName})

    Note over Teacher,Student: 3. Session Start (webhook)

    HMS->>API: POST /api/webhooks/100ms {event: session.open.success}
    API->>DB: UPDATE edu_live_sessions SET status=live, started_at=now()

    Note over Teacher,Student: 4. Student Joins

    Student->>API: GET /api/edu/live/sessions/:id/join-token
    API->>HMS: POST /v2/auth-token {role: "edu-guest"}
    HMS-->>API: JWT token
    HMS->>API: POST /api/webhooks/100ms {event: peer.join.success}
    API->>DB: UPSERT edu_live_attendance {joined_at, status: present}

    Note over Teacher,Student: 5. Session Ends

    HMS->>API: POST /api/webhooks/100ms {event: peer.leave.success}
    API->>DB: UPDATE edu_live_attendance {left_at, duration_seconds}
    HMS->>API: POST /api/webhooks/100ms {event: session.close.success}
    API->>DB: UPDATE edu_live_sessions SET status=ended, ended_at=now()
    HMS->>API: POST /api/webhooks/100ms {event: recording.success, recording_url}
    API->>DB: INSERT edu_live_recordings {status: processing}
    API->>Inngest: emit edu.live.recording.ready
```

---

## Recording Processing Flow

```mermaid
flowchart TD
    W["100ms webhook<br/>recording.success<br/>{recording_url, duration}"] --> DB1["INSERT edu_live_recordings<br/>{status: processing}"]
    DB1 --> Inngest["Inngest: edu/live.process-recording"]

    Inngest --> S1["Step 1: Download<br/>recording from 100ms URL<br/>(short-lived)"]
    S1 --> S2["Step 2: Upload to R2<br/>via file service<br/>UPDATE r2_key"]
    S2 --> S3{Mux enabled?}
    S3 -->|Yes| S4["Step 3: Ingest to Mux<br/>for HLS streaming<br/>UPDATE mux_asset_id, mux_playback_id"]
    S3 -->|No| S5["Step 3: Skip<br/>(R2 direct download)"]
    S4 --> S6["Step 4: UPDATE status=ready"]
    S5 --> S6
    S6 --> S7["Step 5: Notify enrolled students<br/>recording available"]
```

---

## 100ms Account Setup (One-Time)

Create two roles in the 100ms dashboard:

| Role | Permissions |
|---|---|
| `edu-host` | Publish cam/mic, subscribe, record, mute others, end room |
| `edu-guest` | Publish cam/mic, subscribe — cannot mute others or end room |

One template shared across all tenants. Tenant isolation via room naming: `tenant-{tenantId}-{sessionId}`.

Enable composite recording in the template settings.

---

## Webhook Handler

```typescript
// verticals/learnity/edu-live/app/api/webhooks/100ms/route.ts
export async function POST(request: Request) {
  const body = await request.json();
  verifyHmsSignature(request, body); // throws on invalid signature

  const tenantId = extractTenantFromRoomName(body.data.room_name);

  return withTenant(tenantId, async () => {
    switch (body.type) {
      case 'session.open.success':   return handleSessionStart(body);
      case 'session.close.success':  return handleSessionEnd(body);
      case 'peer.join.success':      return handlePeerJoin(body);
      case 'peer.leave.success':     return handlePeerLeave(body);
      case 'recording.success':      return handleRecordingReady(body);
    }
  });
}
```

This file is a critical correctness dependency — attendance and recording both depend on it.

---

## What Lives Where

| Data | Location | Notes |
|---|---|---|
| Room ID, room code | `edu_live_sessions` | Persisted at schedule time |
| Join tokens | `edu_live_session_participants` | Short-lived JWTs; re-issued on re-join |
| Raw recording file | 100ms → R2 | Inngest job downloads and re-uploads |
| HLS playback | Mux | Optional; add post-MVP for better streaming quality |
| Attendance records | `edu_live_attendance` | Auto-created from 100ms webhooks |
| Live chat messages | Ably channel | Ephemeral — not persisted in DB |

---

## Recording Replay Flow

```mermaid
flowchart LR
    Student["Student requests<br/>GET /api/edu/live/recordings/:id/playback-url"] --> Auth["Verify student is enrolled<br/>in session's course"]
    Auth --> Check{mux_playback_id<br/>available?}
    Check -->|Yes| Mux["Return Mux signed<br/>playback URL<br/>(HLS streaming)"]
    Check -->|No| R2["Return R2 signed URL<br/>(direct download, TTL 2h)"]
    Mux --> Player["mux-player-react<br/>in browser"]
    R2 --> Browser["video element<br/>in browser"]
```

