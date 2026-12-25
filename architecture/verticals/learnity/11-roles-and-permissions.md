# Education Roles & Permissions

## Role System

Education roles extend the platform RBAC. They are stored in `edu_role_assignments` (separate table from platform `memberships`). A user can hold multiple edu roles in the same tenant (e.g., a teacher who is also a parent).

```sql
CREATE TABLE edu_role_assignments (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id  uuid NOT NULL REFERENCES tenants(id),
  user_id    uuid NOT NULL REFERENCES users(id),
  edu_role   text NOT NULL,  -- institution_admin|teacher|student|guardian|manager
  granted_by uuid REFERENCES users(id),
  granted_at timestamptz DEFAULT now(),
  UNIQUE (tenant_id, user_id, edu_role)
);
```

---

## Role Hierarchy

```mermaid
graph TD
    PO["Platform: owner"] --> IA["institution_admin<br/>(implicit)"]
    PA["Platform: admin"] --> IA2["institution_admin"]
    PA --> TE["teacher"]
    PM["Platform: member"] --> TE2["teacher"]
    PM --> ST["student"]
    PM --> GU["guardian"]
    PM --> MA["manager"]

    style IA fill:#d4edda
    style IA2 fill:#d4edda
    style GU fill:#fff3cd
    style MA fill:#cce5ff
```

### Platform Role → Edu Role Mapping

| Platform Role | Allowed Edu Roles |
|---|---|
| owner | institution_admin (implicit) |
| admin | institution_admin, teacher |
| member | teacher, student, guardian, manager |

### Edu Role by Institution Type

| Edu Role | K-12 | Higher Ed | Tutoring | Corporate |
|---|---|---|---|---|
| institution_admin | ✓ | ✓ | ✓ | ✓ |
| teacher | ✓ | ✓ (faculty) | ✓ (tutor) | ✓ (instructor) |
| student | ✓ | ✓ | ✓ | ✓ (learner) |
| guardian | ✓ | — | optional | — |
| manager | — | — | — | ✓ |

---

## Permission Enforcement Flow

```mermaid
sequenceDiagram
    participant API as API Route
    participant Can as can(user, action, resource)
    participant DB as edu_role_assignments

    API->>Can: can(ctx.user, 'assignment:grade', assignment)
    Can->>DB: SELECT edu_role WHERE tenant_id=? AND user_id=?
    DB-->>Can: ['teacher']
    Can->>Can: Check permission matrix:<br/>teacher can grade own-course assignments?
    Can->>Can: Check ownership: assignment.course.teacher_id === user.id?
    Can-->>API: true / false
    API->>API: proceed or throw ForbiddenError
```

### Central Permission Function

All 7 edu modules import from one place:

```
verticals/learnity/edu-shared/permissions.ts → can(user, action, resource)
```

This is the first file to implement. Everything else depends on it.

---

## Permission Matrix

Notation: `R` = read, `C` = create, `U` = update, `D` = delete, `—` = no access.

### edu-people

| Action | institution_admin | teacher | student | guardian | manager |
|---|---|---|---|---|---|
| View all student profiles | R | R (own class only) | self only | child only | R (own team) |
| Create/edit student profiles | CRUD | — | self-update only | — | — |
| View teacher profiles | R | R | R | — | R |
| Create/manage classes | CRUD | CRU (own) | — | — | — |
| Add members to class | CRUD | CRU (own class) | — | — | — |
| View guardian links | R | R (own students) | — | self | — |

### edu-courses

| Action | institution_admin | teacher | student | guardian | manager |
|---|---|---|---|---|---|
| Create/edit course | CRUD | CRUD (own) | — | — | — |
| Publish course | RU | U (own) | — | — | — |
| View course content | R | R | R (enrolled only) | R (child's courses) | R (team's courses) |
| Track lesson progress | — | R (students') | RW (own) | R (child's) | R |

### edu-assignments

| Action | institution_admin | teacher | student | guardian | manager |
|---|---|---|---|---|---|
| Create assignment | CRUD | CRUD (own course) | — | — | — |
| Submit assignment | — | — | C (own, enrolled) | — | — |
| View submissions | R | R (own course) | self only | child's only | team only |
| Grade submission | — | CRU (own course) | — | — | — |
| View grade book | R | R (own course) | self only | child's only | team only |

### edu-assessments

| Action | institution_admin | teacher | student | guardian | manager |
|---|---|---|---|---|---|
| Manage question bank | CRUD | CRUD (own) | — | — | — |
| Create/publish exam | CRUD | CRUD (own course) | — | — | — |
| Take exam | — | — | R+C (active, enrolled) | — | — |
| View all results | R | R (own exam) | self only | child's only | team only |
| View proctoring flags | R | R (own exam) | — | — | — |

### edu-live

| Action | institution_admin | teacher | student | guardian | manager |
|---|---|---|---|---|---|
| Schedule session | CRUD | CRUD (own) | — | — | — |
| Start/end session (host) | — | U (own) | — | — | — |
| Join session | — | R | R (enrolled) | — | R |
| View recordings | R | R (own) | R (enrolled) | R (child's) | R (team's) |
| View attendance | R | R (own session) | self | child's | team |

### edu-messaging

| Action | institution_admin | teacher | student | guardian | manager |
|---|---|---|---|---|---|
| Post announcement | C | C (own class/course) | — | — | — |
| Read announcement | R | R | R (enrolled) | R (child's channels) | R |
| Post in discussion | C | C | C (enrolled) | — | C |
| Send DM | C | C | C | — | C |
| Read DM | self | self | self | — | self |

**As-built announcement / notification actions** (see [15-messaging](15-messaging.md)).
Only `edu:announcement:manage-categories` is admin-restricted; the rest are either
already granted or self-scoped:

| `EduAction` | institution_admin | teacher | student | guardian | manager | Notes |
|---|---|---|---|---|---|---|
| `edu:announcement:manage-categories` | ✓ | — | — | — | — | Create/list announcement categories. Admin-only (+ owner/admin tenantRole bypass). Gates the `CategoryManager` UI. |
| `edu:announcement:post` | ✓ | ✓ | — | — | — | Post an announcement into an existing category (triggers notification fan-out). |
| Subscribe to a category | ✓ | ✓ | ✓ | ✓ | ✓ | Opt-in, self-serve — **no `can()` gate**, scoped by `user_id`. |
| Read / mark own notifications | ✓ | ✓ | ✓ | ✓ | ✓ | Self-scoped by `user_id` — no gate. |


### edu-reports

| Action | institution_admin | teacher | student | guardian | manager |
|---|---|---|---|---|---|
| Institution overview | R | — | — | — | — |
| Class/cohort report | R | R (own) | — | — | — |
| Student progress report | R | R (own students) | self | child's | team |
| Export report (PDF/CSV) | R | R (own) | self | child's | team |
| Trigger snapshot refresh | C | — | — | — | — |

