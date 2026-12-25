# Education Messaging Architecture

> **Two subsystems live in `edu-messaging`:**
> 1. **Chat** — `edu_channels` / `edu_messages`, real-time via Ably. Described below (design target; Ably fan-out/Inngest/email digest are aspirational).
> 2. **Announcements → in-app notifications** — DB-backed, shipped. See the next section.

---

## As-Built: Announcements → In-App Notifications

Admins create announcement **categories**; teachers/admins post **announcements**
into a category; students **opt-in subscribe** to categories; posting fans out an
in-app **notification** to every subscriber, surfaced in the dashboard header bell.
There is **no email and no Ably** on this path — delivery is a plain DB write.

**Tables** (`learnity/src/db/src/schema/notifications.ts`, see [13-database-schema](13-database-schema.md)):
`edu_announcement_categories`, `edu_category_subscriptions`, `edu_announcements`,
`edu_notifications` (+ `edu_notification_type` enum).

**Permission:** category management is gated by `edu:announcement:manage-categories`
(institution_admin + owner/admin tenant roles only). Posting is gated by
`edu:announcement:post` (admin + teacher). Subscribing and reading own
notifications are self-scoped by `user_id` — no `can()` gate.

```mermaid
sequenceDiagram
    participant Admin
    participant Teacher
    participant Student
    participant API as apps/web /api/edu/*
    participant Data as edu-messaging/src/data.ts
    participant DB as Postgres (withTenant)

    Admin->>API: POST /api/edu/announcements/categories {name}
    Note over API: can(user,"edu:announcement:manage-categories")
    API->>DB: INSERT edu_announcement_categories

    Student->>API: POST /api/edu/subscriptions {categoryId}
    API->>DB: INSERT edu_category_subscriptions (onConflictDoNothing)

    Teacher->>API: POST /api/edu/announcements {categoryId,title,body}
    Note over API: can(user,"edu:announcement:post")
    API->>Data: createAnnouncementWithFanOut(...)
    Data->>DB: (single withTenant tx)
    Data->>DB: INSERT edu_announcements
    Data->>DB: SELECT subscriber user_ids for category
    Data->>DB: bulk INSERT edu_notifications {type:"announcement",<br/>link_href:"/dashboard/announcements", announcement_id}

    Student->>API: GET /api/edu/notifications?unread=1
    API->>DB: SELECT items + unreadCount (read_at IS NULL)
    API-->>Student: {items, unreadCount}  → header bell badge
    Student->>API: PATCH /api/edu/notifications {id | all:true}
    API->>DB: UPDATE read_at = now() (guarded by user_id)
```

**Fan-out invariants**
- The announcement insert + subscriber lookup + notification bulk-insert run in a
  **single `withTenant` transaction** — RLS needs `app.current_tenant_id` set.
- Live-class notifications reuse the same `edu_notifications` table with
  `type:"live_scheduled"` and are written by `edu-live` directly via
  `@nimasu/db/schema` (avoids a circular dep on `edu-messaging`). See
  [14-live-classes](14-live-classes.md).
- Server data services are exported from `@nimasu/edu-messaging/data` and imported
  **only** by API routes / server pages — never from `./ui` (bundle boundary).

**Client surface**
- `@nimasu/edu-messaging/ui`: `AnnouncementsPage`, `CategoryManager` (admin-only),
  `SubscriptionPanel` (student opt-in).
- Header bell: `apps/web/components/dashboard/header.tsx` uses the
  `@nimasu/api-client` hooks `useNotifications` (light poll), `useMarkNotificationRead`,
  `useMarkAllRead`.

---

## Design Principle (Chat subsystem)

**Ably carries real-time delivery. The DB is the source of truth.**

Every message is written to `edu_messages` first, then published to Ably. Ably is write-through only. If Ably is down, messages still persist and are visible on next page load.

---

## Channel Architecture

```mermaid
graph TD
    subgraph "Ably Channel Namespace: edu:{tenantId}:..."
        A["channel:{channelId}<br/>Course discussions<br/>Announcements"]
        B["dm:{channelId}<br/>Direct messages"]
        C["live:{sessionId}:chat<br/>Live class chat<br/>(ephemeral)"]
        D["live:{sessionId}:presence<br/>Participant presence<br/>during live session"]
        E["user:{userId}:notifications<br/>Per-user notification push<br/>+ badge increment"]
    end
```

| Channel Pattern | Purpose |
|---|---|
| `edu:{tenantId}:channel:{channelId}` | Course discussions, announcements |
| `edu:{tenantId}:dm:{channelId}` | Direct messages |
| `edu:{tenantId}:live:{sessionId}:chat` | Live class chat (ephemeral) |
| `edu:{tenantId}:live:{sessionId}:presence` | Participant presence during live session |
| `edu:{tenantId}:user:{userId}:notifications` | Per-user real-time notification push |

---

## Message Send Flow

```mermaid
sequenceDiagram
    participant Sender
    participant API as POST /api/edu/messaging/channels/:id/messages
    participant DB as Neon Postgres
    participant Ably
    participant Inngest
    participant Receiver

    Sender->>API: {body_text, parent_id?, attachments?}
    API->>API: Verify sender is channel member<br/>role !== 'read_only' (403 for guardians)
    API->>DB: INSERT edu_messages → get message ID
    DB-->>API: message record
    alt Has attachments
        API->>API: Upload via file service
        API->>DB: INSERT edu_message_attachments
    end
    API->>Ably: publish(channel, message) [fire-and-forget]
    API->>Inngest: emit edu.message.sent
    API-->>Sender: 201 + message

    Ably-->>Receiver: Real-time delivery to subscribed clients

    Note over Inngest: Fanout job (offline members)
    Inngest->>DB: Fetch channel members not online<br/>(check Ably presence or last_seen)
    Inngest->>DB: INSERT platform notification records
    Inngest->>Ably: publish user:{userId}:notifications<br/>(badge increment for online users)
    Inngest->>Inngest: Accumulate for email digest<br/>(max 1 email/user/day via Resend)
```

---

## Guardian Read-Only Access Flow

```mermaid
sequenceDiagram
    participant Event as Inngest event:<br/>edu.student.enrolled
    participant Job as edu/people.on-student-enrolled
    participant DB as Neon Postgres

    Event->>Job: {studentId, courseId, tenantId}
    Job->>DB: SELECT guardian_ids linked to this student
    loop For each guardian
        Job->>DB: Find announcement channels for enrolled course
        Job->>DB: UPSERT edu_channel_members<br/>{role: 'read_only'}
    end

    Note over DB: When student unenrolled:
    Job->>DB: DELETE edu_channel_members for guardians
```

Guardians cannot post in any channel. The send handler checks `role === 'read_only'` and returns 403.

---

## Unread Count Badge Flow

```mermaid
sequenceDiagram
    participant Client
    participant Ably
    participant API
    participant DB

    Client->>Ably: Subscribe to edu:{tenantId}:user:{userId}:notifications
    Note over Client,DB: On page load
    Client->>API: GET /api/edu/messaging/channels/:id/messages
    API->>DB: SELECT count(*) FROM edu_messages<br/>WHERE channel_id=? AND created_at ><br/>(SELECT last_read_at FROM edu_message_reads<br/>WHERE channel_id=? AND user_id=?)
    DB-->>API: unread count
    API-->>Client: messages + unread count

    Note over Client,DB: When user opens channel
    Client->>API: POST /api/edu/messaging/channels/:id/read
    API->>DB: UPSERT edu_message_reads<br/>{last_read_message_id, last_read_at}
    Client->>Client: Clear badge (optimistic)
```

---

## Live Class Chat (Ephemeral)

During a 100ms session, chat uses a parallel Ably channel (`edu:{tenantId}:live:{sessionId}:chat`).

**Chat messages during live sessions are NOT persisted to DB.** Rationale: live chat is high-volume low-value noise. The recording is the persistent artifact. Ably retains history for 2 days on the free tier — enough for post-session review if needed.

```mermaid
flowchart LR
    LiveChat["Live session chat message"] --> AblyChannel["Ably channel:<br/>edu:{tenantId}:live:{sessionId}:chat"]
    AblyChannel --> Participants["All session participants<br/>(real-time delivery)"]
    AblyChannel --> AblyHistory["Ably 2-day history<br/>(ephemeral)"]
    AblyChannel -.->|"Optional archive job<br/>after session ends"| DB["edu_messages<br/>{type: live_chat_archive}"]
```

---

## Async Thread Pagination

Cursor-based pagination using composite `(created_at, id)`:

```
GET /api/edu/messaging/channels/:id/messages?limit=50&before=<cursor>
GET /api/edu/messaging/channels/:id/messages/:messageId/replies
POST /api/edu/messaging/channels/:id/messages   — with optional parent_id for reply
```

