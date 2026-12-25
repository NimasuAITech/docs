# Education Database Schema

All tables: `tenant_id uuid NOT NULL`, RLS enabled via `withTenant()`. All `id` columns: `uuid DEFAULT gen_random_uuid()`. All tables include `created_at timestamptz DEFAULT now()`. Every table lives in the education vertical's self-contained `learnity` schema (platform base tables + `edu_*` module tables); see `docs/architecture/platform/04-data-architecture.md`.

---

## Drizzle Relations: `many()` needs a matching `one()`

When adding a `relations()` block in the schema (`learnity/src/db/src/schema/*.ts`), any
`many(Target)` **must** have a matching inverse `one(Source, { fields, references })` in
`Target`'s own `relations()` block. Drizzle uses the `one()` side — with `fields`/`references`
naming the foreign key — to know which FK joins the two tables.

Omitting it throws `There is not enough information to infer relation "X.Y"` — surfaced by Drizzle Studio and by any `db.query.*.findMany({ with: {...} })` traversal. Example:

```ts
// parent side
export const eduLiveSessionsRelations = relations(eduLiveSessions, ({ many }) => ({
  participants: many(eduLiveSessionParticipants),
}));

// child side — REQUIRED, or the relation above cannot be inferred
export const eduLiveSessionParticipantsRelations = relations(eduLiveSessionParticipants, ({ one }) => ({
  session: one(eduLiveSessions, {
    fields: [eduLiveSessionParticipants.sessionId],
    references: [eduLiveSessions.id],
  }),
}));
```

---

## Cross-Module Entity Relationships

```mermaid
erDiagram
    edu_enrollments {
        uuid id PK
        uuid tenant_id
        uuid student_id FK
        uuid course_id FK
        uuid class_id FK
        text status
    }
    edu_courses {
        uuid id PK
        uuid tenant_id
        text title
        text status
        uuid created_by FK
    }
    edu_lessons {
        uuid id PK
        uuid tenant_id
        uuid course_id FK
        uuid section_id FK
        text type
    }
    edu_assignments {
        uuid id PK
        uuid tenant_id
        uuid course_id FK
        date due_date
        text status
    }
    edu_submissions {
        uuid id PK
        uuid tenant_id
        uuid assignment_id FK
        uuid student_id FK
        text status
    }
    edu_exams {
        uuid id PK
        uuid tenant_id
        uuid course_id FK
        integer duration_minutes
        text status
    }
    edu_exam_attempts {
        uuid id PK
        uuid tenant_id
        uuid exam_id FK
        uuid student_id FK
        text status
        numeric score
    }
    edu_live_sessions {
        uuid id PK
        uuid tenant_id
        uuid course_id FK
        text hms_room_id
        text status
    }
    edu_live_attendance {
        uuid id PK
        uuid tenant_id
        uuid session_id FK
        uuid student_id FK
        text status
    }
    edu_channels {
        uuid id PK
        uuid tenant_id
        uuid course_id FK
        text type
    }
    edu_messages {
        uuid id PK
        uuid tenant_id
        uuid channel_id FK
        uuid sender_id FK
        uuid parent_id FK
    }
    edu_announcement_categories {
        uuid id PK
        uuid tenant_id
        text name
        text created_by
    }
    edu_category_subscriptions {
        uuid id PK
        uuid tenant_id
        uuid category_id FK
        text user_id
    }
    edu_announcements {
        uuid id PK
        uuid tenant_id
        uuid category_id FK
        text posted_by
    }
    edu_notifications {
        uuid id PK
        uuid tenant_id
        text user_id
        text type
        uuid announcement_id FK
        uuid live_session_id FK
    }

    edu_courses ||--o{ edu_enrollments : "enrolled in"
    edu_courses ||--o{ edu_lessons : "contains"
    edu_courses ||--o{ edu_assignments : "has"
    edu_courses ||--o{ edu_exams : "has"
    edu_courses ||--o{ edu_live_sessions : "has"
    edu_courses ||--o{ edu_channels : "has"
    edu_assignments ||--o{ edu_submissions : "receives"
    edu_exams ||--o{ edu_exam_attempts : "attempted by"
    edu_live_sessions ||--o{ edu_live_attendance : "tracks"
    edu_channels ||--o{ edu_messages : "contains"
    edu_messages ||--o{ edu_messages : "replies to"
    edu_announcement_categories ||--o{ edu_category_subscriptions : "subscribed to"
    edu_announcement_categories ||--o{ edu_announcements : "contains"
    edu_announcements ||--o{ edu_notifications : "fans out to"
    edu_live_sessions ||--o{ edu_notifications : "fans out to"
```

---

## edu-people Tables

```sql
-- Education role assignments (extends platform memberships)
CREATE TABLE edu_role_assignments (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id  uuid NOT NULL REFERENCES tenants(id),
  user_id    uuid NOT NULL REFERENCES users(id),
  edu_role   text NOT NULL,  -- institution_admin|teacher|student|guardian|manager
  granted_by uuid REFERENCES users(id),
  granted_at timestamptz DEFAULT now(),
  UNIQUE (tenant_id, user_id, edu_role)
);
CREATE INDEX idx_era_tenant_user ON edu_role_assignments(tenant_id, user_id);

CREATE TABLE edu_student_profiles (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     uuid NOT NULL REFERENCES tenants(id),
  user_id       uuid NOT NULL REFERENCES users(id),
  grade_level   text,
  enrollment_no text,
  dob           date,
  metadata      jsonb DEFAULT '{}',
  created_at    timestamptz DEFAULT now(),
  updated_at    timestamptz DEFAULT now(),
  UNIQUE (tenant_id, user_id)
);
CREATE INDEX idx_esp_tenant ON edu_student_profiles(tenant_id);

CREATE TABLE edu_teacher_profiles (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id      uuid NOT NULL REFERENCES tenants(id),
  user_id        uuid NOT NULL REFERENCES users(id),
  subjects       text[],
  qualifications text[],
  bio            text,
  metadata       jsonb DEFAULT '{}',
  created_at     timestamptz DEFAULT now(),
  updated_at     timestamptz DEFAULT now(),
  UNIQUE (tenant_id, user_id)
);

CREATE TABLE edu_guardian_profiles (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id  uuid NOT NULL REFERENCES tenants(id),
  user_id    uuid NOT NULL REFERENCES users(id),
  phone      text,
  relation   text,
  metadata   jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE (tenant_id, user_id)
);

CREATE TABLE edu_guardian_student_links (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    uuid NOT NULL REFERENCES tenants(id),
  guardian_id  uuid NOT NULL REFERENCES edu_guardian_profiles(id),
  student_id   uuid NOT NULL REFERENCES edu_student_profiles(id),
  verified     boolean DEFAULT false,
  created_at   timestamptz DEFAULT now(),
  UNIQUE (tenant_id, guardian_id, student_id)
);
CREATE INDEX idx_egsl_student ON edu_guardian_student_links(tenant_id, student_id);

CREATE TABLE edu_classes (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        uuid NOT NULL REFERENCES tenants(id),
  name             text NOT NULL,
  description      text,
  academic_year    text,
  institution_type text,  -- k12|higher_ed|tutoring|corporate
  status           text DEFAULT 'active',
  created_by       uuid NOT NULL REFERENCES users(id),
  created_at       timestamptz DEFAULT now(),
  updated_at       timestamptz DEFAULT now()
);
CREATE INDEX idx_ec_tenant ON edu_classes(tenant_id);

CREATE TABLE edu_class_memberships (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id),
  class_id  uuid NOT NULL REFERENCES edu_classes(id),
  user_id   uuid NOT NULL REFERENCES users(id),
  role      text NOT NULL,  -- teacher|student
  joined_at timestamptz DEFAULT now(),
  UNIQUE (tenant_id, class_id, user_id)
);
CREATE INDEX idx_ecm_class ON edu_class_memberships(tenant_id, class_id);
CREATE INDEX idx_ecm_user  ON edu_class_memberships(tenant_id, user_id);

CREATE TABLE edu_enrollments (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    uuid NOT NULL REFERENCES tenants(id),
  student_id   uuid NOT NULL REFERENCES edu_student_profiles(id),
  course_id    uuid NOT NULL REFERENCES edu_courses(id),
  class_id     uuid REFERENCES edu_classes(id),
  status       text DEFAULT 'active',  -- active|completed|dropped
  enrolled_at  timestamptz DEFAULT now(),
  completed_at timestamptz,
  UNIQUE (tenant_id, student_id, course_id)
);
CREATE INDEX idx_ee_student ON edu_enrollments(tenant_id, student_id);
CREATE INDEX idx_ee_course  ON edu_enrollments(tenant_id, course_id);
```

---

## edu-courses Tables

```sql
CREATE TABLE edu_courses (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        uuid NOT NULL REFERENCES tenants(id),
  title            text NOT NULL,
  description      text,
  cover_image_key  text,
  status           text DEFAULT 'draft',  -- draft|published|archived
  mode             text DEFAULT 'self_paced',  -- self_paced|scheduled
  scheduled_start  timestamptz,
  scheduled_end    timestamptz,
  created_by       uuid NOT NULL REFERENCES users(id),
  is_template      boolean DEFAULT false,
  template_of      uuid REFERENCES edu_courses(id),
  created_at       timestamptz DEFAULT now(),
  updated_at       timestamptz DEFAULT now()
);
CREATE INDEX idx_ecourse_tenant ON edu_courses(tenant_id);
CREATE INDEX idx_ecourse_status ON edu_courses(tenant_id, status);

CREATE TABLE edu_course_prerequisites (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       uuid NOT NULL REFERENCES tenants(id),
  course_id       uuid NOT NULL REFERENCES edu_courses(id),
  prerequisite_id uuid NOT NULL REFERENCES edu_courses(id),
  UNIQUE (tenant_id, course_id, prerequisite_id)
);

CREATE TABLE edu_course_sections (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id),
  course_id uuid NOT NULL REFERENCES edu_courses(id),
  title     text NOT NULL,
  position  integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);
CREATE INDEX idx_ecs_course ON edu_course_sections(tenant_id, course_id);

CREATE TABLE edu_lessons (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id            uuid NOT NULL REFERENCES tenants(id),
  section_id           uuid NOT NULL REFERENCES edu_course_sections(id),
  course_id            uuid NOT NULL REFERENCES edu_courses(id),
  title                text NOT NULL,
  position             integer NOT NULL DEFAULT 0,
  type                 text NOT NULL,  -- video|rich_text|pdf|quiz
  mux_playback_id      text,
  mux_asset_id         text,
  content_json         jsonb,          -- Tiptap JSON for rich_text
  attachment_key       text,           -- R2 file key for pdf
  attachment_filename  text,
  quiz_config          jsonb,          -- inline quiz (not question bank)
  duration_seconds     integer,
  is_free_preview      boolean DEFAULT false,
  created_at           timestamptz DEFAULT now(),
  updated_at           timestamptz DEFAULT now()
);
CREATE INDEX idx_el_section ON edu_lessons(tenant_id, section_id);
CREATE INDEX idx_el_course  ON edu_lessons(tenant_id, course_id);

CREATE TABLE edu_lesson_progress (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    uuid NOT NULL REFERENCES tenants(id),
  student_id   uuid NOT NULL REFERENCES edu_student_profiles(id),
  lesson_id    uuid NOT NULL REFERENCES edu_lessons(id),
  course_id    uuid NOT NULL REFERENCES edu_courses(id),
  status       text DEFAULT 'not_started',  -- not_started|in_progress|completed
  progress_pct integer DEFAULT 0,
  completed_at timestamptz,
  UNIQUE (tenant_id, student_id, lesson_id)
);
CREATE INDEX idx_elp_student ON edu_lesson_progress(tenant_id, student_id);
CREATE INDEX idx_elp_course  ON edu_lesson_progress(tenant_id, course_id);
```

---

## edu-assignments Tables

```sql
CREATE TABLE edu_assignments (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         uuid NOT NULL REFERENCES tenants(id),
  course_id         uuid REFERENCES edu_courses(id),
  class_id          uuid REFERENCES edu_classes(id),
  title             text NOT NULL,
  instructions_json jsonb,
  due_date          timestamptz,
  max_score         numeric(6,2) DEFAULT 100,
  late_policy       text DEFAULT 'accept',  -- accept|reject|deduct_percent
  late_deduct_pct   integer,
  gradebook_cat_id  uuid REFERENCES edu_gradebook_categories(id),
  created_by        uuid NOT NULL REFERENCES users(id),
  status            text DEFAULT 'draft',  -- draft|published|closed
  created_at        timestamptz DEFAULT now(),
  updated_at        timestamptz DEFAULT now()
);
CREATE INDEX idx_ea_course ON edu_assignments(tenant_id, course_id);

CREATE TABLE edu_assignment_attachments (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     uuid NOT NULL REFERENCES tenants(id),
  assignment_id uuid NOT NULL REFERENCES edu_assignments(id),
  file_key      text NOT NULL,
  filename      text NOT NULL,
  mime_type     text,
  created_at    timestamptz DEFAULT now()
);

CREATE TABLE edu_assignment_rubrics (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     uuid NOT NULL REFERENCES tenants(id),
  assignment_id uuid NOT NULL REFERENCES edu_assignments(id),
  title         text NOT NULL,
  created_at    timestamptz DEFAULT now()
);

CREATE TABLE edu_assignment_rubric_criteria (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid NOT NULL REFERENCES tenants(id),
  rubric_id   uuid NOT NULL REFERENCES edu_assignment_rubrics(id),
  label       text NOT NULL,
  max_points  numeric(6,2) NOT NULL,
  description text,
  position    integer DEFAULT 0
);

CREATE TABLE edu_submissions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     uuid NOT NULL REFERENCES tenants(id),
  assignment_id uuid NOT NULL REFERENCES edu_assignments(id),
  student_id    uuid NOT NULL REFERENCES edu_student_profiles(id),
  content_text  text,
  content_json  jsonb,
  submitted_at  timestamptz DEFAULT now(),
  is_late       boolean DEFAULT false,
  status        text DEFAULT 'submitted',  -- submitted|graded|returned
  UNIQUE (tenant_id, assignment_id, student_id)
);
CREATE INDEX idx_es_assignment ON edu_submissions(tenant_id, assignment_id);
CREATE INDEX idx_es_student    ON edu_submissions(tenant_id, student_id);

CREATE TABLE edu_submission_attachments (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     uuid NOT NULL REFERENCES tenants(id),
  submission_id uuid NOT NULL REFERENCES edu_submissions(id),
  file_key      text NOT NULL,
  filename      text NOT NULL,
  mime_type     text,
  created_at    timestamptz DEFAULT now()
);

CREATE TABLE edu_submission_grades (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       uuid NOT NULL REFERENCES tenants(id),
  submission_id   uuid NOT NULL REFERENCES edu_submissions(id) UNIQUE,
  graded_by       uuid NOT NULL REFERENCES users(id),
  score           numeric(6,2),
  max_score       numeric(6,2),
  feedback_text   text,
  feedback_json   jsonb,
  ai_suggestion   jsonb,          -- raw AI response, always stored for audit
  criteria_scores jsonb DEFAULT '{}',
  graded_at       timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

CREATE TABLE edu_gradebook_categories (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id  uuid NOT NULL REFERENCES tenants(id),
  course_id  uuid NOT NULL REFERENCES edu_courses(id),
  name       text NOT NULL,
  weight_pct integer NOT NULL,  -- must sum to 100 per course
  created_at timestamptz DEFAULT now()
);
CREATE INDEX idx_egc_course ON edu_gradebook_categories(tenant_id, course_id);

CREATE TABLE edu_gradebook_entries (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    uuid NOT NULL REFERENCES tenants(id),
  course_id    uuid NOT NULL REFERENCES edu_courses(id),
  student_id   uuid NOT NULL REFERENCES edu_student_profiles(id),
  category_id  uuid REFERENCES edu_gradebook_categories(id),
  source_type  text NOT NULL,   -- assignment|exam
  source_id    uuid NOT NULL,
  score        numeric(6,2),
  max_score    numeric(6,2),
  weight       numeric(5,4) DEFAULT 1.0,
  recorded_at  timestamptz DEFAULT now()
);
CREATE INDEX idx_ege_student ON edu_gradebook_entries(tenant_id, student_id);
CREATE INDEX idx_ege_course  ON edu_gradebook_entries(tenant_id, course_id);
```

---

## edu-assessments Tables

```sql
CREATE TABLE edu_question_bank (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       uuid NOT NULL REFERENCES tenants(id),
  created_by      uuid NOT NULL REFERENCES users(id),
  type            text NOT NULL,  -- mcq|true_false|fill_blank|short_answer|essay|file_upload
  question_text   text NOT NULL,
  question_json   jsonb,
  explanation     text,
  difficulty      text,  -- easy|medium|hard
  tags            text[],
  is_ai_generated boolean DEFAULT false,
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);
CREATE INDEX idx_eqb_tenant ON edu_question_bank(tenant_id);
CREATE INDEX idx_eqb_tags   ON edu_question_bank USING gin(tags);

CREATE TABLE edu_question_options (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid NOT NULL REFERENCES tenants(id),
  question_id uuid NOT NULL REFERENCES edu_question_bank(id),
  option_text text NOT NULL,
  is_correct  boolean DEFAULT false,
  position    integer DEFAULT 0
);
CREATE INDEX idx_eqo_question ON edu_question_options(question_id);

CREATE TABLE edu_exams (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         uuid NOT NULL REFERENCES tenants(id),
  course_id         uuid REFERENCES edu_courses(id),
  class_id          uuid REFERENCES edu_classes(id),
  title             text NOT NULL,
  instructions      text,
  duration_minutes  integer,           -- null = untimed
  shuffle_questions boolean DEFAULT false,
  shuffle_options   boolean DEFAULT false,
  pass_score        numeric(5,2),
  max_attempts      integer DEFAULT 1,
  opens_at          timestamptz,
  closes_at         timestamptz,
  status            text DEFAULT 'draft',  -- draft|published|closed
  created_by        uuid NOT NULL REFERENCES users(id),
  created_at        timestamptz DEFAULT now(),
  updated_at        timestamptz DEFAULT now()
);
CREATE INDEX idx_eexam_course ON edu_exams(tenant_id, course_id);

CREATE TABLE edu_exam_questions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid NOT NULL REFERENCES tenants(id),
  exam_id     uuid NOT NULL REFERENCES edu_exams(id),
  question_id uuid NOT NULL REFERENCES edu_question_bank(id),
  position    integer NOT NULL DEFAULT 0,
  points      numeric(6,2) NOT NULL DEFAULT 1,
  UNIQUE (tenant_id, exam_id, question_id)
);
CREATE INDEX idx_eeq_exam ON edu_exam_questions(tenant_id, exam_id);

CREATE TABLE edu_exam_attempts (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id               uuid NOT NULL REFERENCES tenants(id),
  exam_id                 uuid NOT NULL REFERENCES edu_exams(id),
  student_id              uuid NOT NULL REFERENCES edu_student_profiles(id),
  started_at              timestamptz DEFAULT now(),
  submitted_at            timestamptz,
  time_limit_expires_at   timestamptz,
  status                  text DEFAULT 'in_progress',  -- in_progress|submitted|graded|abandoned
  score                   numeric(6,2),
  max_score               numeric(6,2),
  passed                  boolean,
  proctoring_flags_count  integer DEFAULT 0
);
CREATE INDEX idx_eea_exam    ON edu_exam_attempts(tenant_id, exam_id);
CREATE INDEX idx_eea_student ON edu_exam_attempts(tenant_id, student_id);

CREATE TABLE edu_exam_answers (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        uuid NOT NULL REFERENCES tenants(id),
  attempt_id       uuid NOT NULL REFERENCES edu_exam_attempts(id),
  question_id      uuid NOT NULL REFERENCES edu_question_bank(id),
  selected_options jsonb,         -- array of option IDs for MCQ
  answer_text      text,          -- for short_answer / essay
  answer_json      jsonb,
  file_key         text,          -- for file_upload type
  is_correct       boolean,
  points_awarded   numeric(6,2),
  graded_by        uuid REFERENCES users(id),
  grader_feedback  text,
  graded_at        timestamptz,
  UNIQUE (attempt_id, question_id)
);
CREATE INDEX idx_eeans_attempt ON edu_exam_answers(tenant_id, attempt_id);

CREATE TABLE edu_proctoring_events (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid NOT NULL REFERENCES tenants(id),
  attempt_id  uuid NOT NULL REFERENCES edu_exam_attempts(id),
  event_type  text NOT NULL,  -- tab_switch|focus_loss|copy_paste|time_anomaly
  occurred_at timestamptz DEFAULT now(),
  metadata    jsonb DEFAULT '{}'
);
CREATE INDEX idx_epe_attempt ON edu_proctoring_events(tenant_id, attempt_id);
```

---

## edu-live Tables

```sql
CREATE TABLE edu_live_sessions (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        uuid NOT NULL REFERENCES tenants(id),
  course_id        uuid REFERENCES edu_courses(id),
  class_id         uuid REFERENCES edu_classes(id),
  title            text NOT NULL,
  scheduled_at     timestamptz NOT NULL,
  duration_minutes integer NOT NULL DEFAULT 60,
  host_user_id     uuid NOT NULL REFERENCES users(id),
  hms_room_id      text,
  hms_room_code    text,
  status           text DEFAULT 'scheduled',  -- scheduled|live|ended|cancelled
  started_at       timestamptz,
  ended_at         timestamptz,
  created_at       timestamptz DEFAULT now(),
  updated_at       timestamptz DEFAULT now()
);
CREATE INDEX idx_els_course ON edu_live_sessions(tenant_id, course_id);
CREATE INDEX idx_els_host   ON edu_live_sessions(tenant_id, host_user_id);
CREATE INDEX idx_els_status ON edu_live_sessions(tenant_id, status);

CREATE TABLE edu_live_session_participants (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid NOT NULL REFERENCES tenants(id),
  session_id  uuid NOT NULL REFERENCES edu_live_sessions(id),
  user_id     uuid NOT NULL REFERENCES users(id),
  role        text NOT NULL,  -- host|participant
  join_token  text,
  token_exp   timestamptz,
  joined_at   timestamptz,
  left_at     timestamptz,
  UNIQUE (tenant_id, session_id, user_id)
);
CREATE INDEX idx_elsp_session ON edu_live_session_participants(tenant_id, session_id);

CREATE TABLE edu_live_recordings (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         uuid NOT NULL REFERENCES tenants(id),
  session_id        uuid NOT NULL REFERENCES edu_live_sessions(id),
  hms_recording_id  text,
  r2_key            text,
  mux_asset_id      text,
  mux_playback_id   text,
  status            text DEFAULT 'processing',  -- processing|ready|failed
  duration_seconds  integer,
  created_at        timestamptz DEFAULT now(),
  updated_at        timestamptz DEFAULT now()
);

CREATE TABLE edu_live_attendance (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        uuid NOT NULL REFERENCES tenants(id),
  session_id       uuid NOT NULL REFERENCES edu_live_sessions(id),
  student_id       uuid NOT NULL REFERENCES edu_student_profiles(id),
  joined_at        timestamptz,
  left_at          timestamptz,
  duration_seconds integer,
  status           text DEFAULT 'present',  -- present|absent|late|excused
  UNIQUE (tenant_id, session_id, student_id)
);
CREATE INDEX idx_ela_session ON edu_live_attendance(tenant_id, session_id);
CREATE INDEX idx_ela_student ON edu_live_attendance(tenant_id, student_id);
```

---

## edu-messaging Tables

```sql
CREATE TABLE edu_channels (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid NOT NULL REFERENCES tenants(id),
  type        text NOT NULL,  -- announcement|discussion|dm
  name        text,
  course_id   uuid REFERENCES edu_courses(id),
  class_id    uuid REFERENCES edu_classes(id),
  created_by  uuid NOT NULL REFERENCES users(id),
  is_archived boolean DEFAULT false,
  created_at  timestamptz DEFAULT now()
);
CREATE INDEX idx_emch_course ON edu_channels(tenant_id, course_id);

CREATE TABLE edu_channel_members (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id  uuid NOT NULL REFERENCES tenants(id),
  channel_id uuid NOT NULL REFERENCES edu_channels(id),
  user_id    uuid NOT NULL REFERENCES users(id),
  role       text DEFAULT 'member',  -- admin|member|read_only (guardians get read_only)
  joined_at  timestamptz DEFAULT now(),
  UNIQUE (tenant_id, channel_id, user_id)
);
CREATE INDEX idx_emcm_user ON edu_channel_members(tenant_id, user_id);

CREATE TABLE edu_messages (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id  uuid NOT NULL REFERENCES tenants(id),
  channel_id uuid NOT NULL REFERENCES edu_channels(id),
  parent_id  uuid REFERENCES edu_messages(id),  -- threaded replies
  sender_id  uuid NOT NULL REFERENCES users(id),
  body_text  text,
  body_json  jsonb,
  is_deleted boolean DEFAULT false,
  deleted_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
CREATE INDEX idx_emsg_channel ON edu_messages(tenant_id, channel_id, created_at DESC);
CREATE INDEX idx_emsg_parent  ON edu_messages(tenant_id, parent_id);

CREATE TABLE edu_message_attachments (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id  uuid NOT NULL REFERENCES tenants(id),
  message_id uuid NOT NULL REFERENCES edu_messages(id),
  file_key   text NOT NULL,
  filename   text NOT NULL,
  mime_type  text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE edu_message_reads (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id            uuid NOT NULL REFERENCES tenants(id),
  channel_id           uuid NOT NULL REFERENCES edu_channels(id),
  user_id              uuid NOT NULL REFERENCES users(id),
  last_read_message_id uuid REFERENCES edu_messages(id),
  last_read_at         timestamptz DEFAULT now(),
  UNIQUE (tenant_id, channel_id, user_id)
);
CREATE INDEX idx_emr_user ON edu_message_reads(tenant_id, user_id);
```

---

## edu-messaging Announcement / Notification Tables

In-app announcements and notifications are a distinct table group from the
`edu_channels`/`edu_messages` chat system above. Admins create **categories**,
teachers/admins post **announcements** into a category, students **subscribe**
to categories, and each post fans out an in-app **notification** row to every
subscriber. Delivery is purely DB-backed (no email, no Ably) and surfaced in the
dashboard header bell. Schema lives in
`learnity/src/db/src/schema/notifications.ts`.

```sql
CREATE TYPE edu_notification_type AS ENUM ('announcement', 'live_scheduled');

CREATE TABLE edu_announcement_categories (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name        text NOT NULL,
  description text,
  created_by  text NOT NULL REFERENCES users(id),  -- admin who created it
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, name)
);

CREATE TABLE edu_category_subscriptions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES edu_announcement_categories(id) ON DELETE CASCADE,
  user_id     text NOT NULL REFERENCES users(id) ON DELETE CASCADE,  -- opt-in, self-serve
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, category_id, user_id)
);

CREATE TABLE edu_announcements (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES edu_announcement_categories(id),
  title       text NOT NULL,
  body        text NOT NULL,
  posted_by   text NOT NULL REFERENCES users(id),  -- teacher/admin
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX edu_announcements_tenant_created_idx ON edu_announcements(tenant_id, created_at);

CREATE TABLE edu_notifications (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id         text NOT NULL REFERENCES users(id) ON DELETE CASCADE,  -- recipient
  type            edu_notification_type NOT NULL,
  title           text NOT NULL,
  body            text,
  link_href       text,   -- e.g. /dashboard/announcements or /dashboard/live/<id>/join
  announcement_id uuid REFERENCES edu_announcements(id) ON DELETE CASCADE,
  live_session_id uuid REFERENCES edu_live_sessions(id) ON DELETE CASCADE,
  read_at         timestamptz,  -- null = unread (drives the header bell badge)
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX edu_notifications_user_read_idx ON edu_notifications(tenant_id, user_id, read_at);
```

> **RLS note.** Like every tenant table these need `tenant_isolation` policies,
> but `drizzle-kit generate` only emits `CREATE TABLE` — the policies are added to
> the journal-tracked `learnity/src/db/drizzle/0001_enable_rls.sql` migration (enabling
> RLS on all tenant tables, including these four) and applied automatically by
> `pnpm db:migrate`. When you add new tables, append their `ENABLE RLS` + policy
> statements to the RLS migration so they are not leaked across tenants.

---

## edu-reports Tables

```sql
CREATE TABLE edu_report_snapshots (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     uuid NOT NULL REFERENCES tenants(id),
  report_type   text NOT NULL,  -- student_progress|class_summary|institution_overview|teacher_summary
  subject_id    uuid,           -- student_id, class_id, course_id depending on report_type
  snapshot_data jsonb NOT NULL,
  period_start  date,
  period_end    date,
  generated_at  timestamptz DEFAULT now()
);
CREATE INDEX idx_ers_tenant_type ON edu_report_snapshots(tenant_id, report_type);
CREATE INDEX idx_ers_subject     ON edu_report_snapshots(tenant_id, subject_id);

CREATE TABLE edu_report_exports (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     uuid NOT NULL REFERENCES tenants(id),
  requested_by  uuid NOT NULL REFERENCES users(id),
  report_type   text NOT NULL,
  format        text NOT NULL,  -- pdf|csv
  params        jsonb DEFAULT '{}',
  file_key      text,
  status        text DEFAULT 'pending',  -- pending|generating|ready|failed
  created_at    timestamptz DEFAULT now(),
  ready_at      timestamptz
);
```

