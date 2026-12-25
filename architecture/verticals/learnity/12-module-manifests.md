# Education Module Manifests

All 7 education modules implement `ModuleManifest`. The `dependsOn` field enforces installation order — the module registry will refuse to install a module if its dependencies are not already active for the tenant.

---

## Installation Dependency Order

```mermaid
graph LR
    People["edu-people"] --> Courses["edu-courses"]
    People --> Messaging["edu-messaging"]
    Courses --> Assignments["edu-assignments"]
    Courses --> Assessments["edu-assessments"]
    Courses --> Live["edu-live"]
    Assignments --> Reports["edu-reports"]
    Assessments --> Reports
    Live --> Reports
    People --> Reports
```

---

## edu-people

```
id:                  "edu-people"
name:                "People & Enrollment"
category:            "vertical"
dependsOn:           []
requiredFeatureFlag: "edu:people"

navItems:
  - People          (institution_admin, teacher)
  - My Profile      (all roles)

settingsTabs:
  - Institution     (institution_admin — institution type, academic year)
  - Roles           (institution_admin — role assignments)

webhookEvents:
  - edu.student.enrolled
  - edu.student.unenrolled
  - edu.class.created
  - edu.class.archived
  - edu.guardian.linked

dbTables:
  - edu_role_assignments
  - edu_student_profiles
  - edu_teacher_profiles
  - edu_guardian_profiles
  - edu_guardian_student_links
  - edu_classes
  - edu_class_memberships
  - edu_enrollments
```

---

## edu-courses

```
id:                  "edu-courses"
name:                "Courses & Curriculum"
category:            "vertical"
dependsOn:           ["edu-people"]
requiredFeatureFlag: "edu:courses"

navItems:
  - Courses              (all roles, content filtered by role)
  - Curriculum Builder   (teacher, institution_admin)

webhookEvents:
  - edu.course.published
  - edu.course.archived
  - edu.lesson.completed
  - edu.course.completed

dbTables:
  - edu_courses
  - edu_course_prerequisites
  - edu_course_sections
  - edu_lessons
  - edu_lesson_progress
```

---

## edu-assignments

```
id:                  "edu-assignments"
name:                "Homework & Assignments"
category:            "vertical"
dependsOn:           ["edu-people", "edu-courses"]
requiredFeatureFlag: "edu:assignments"

navItems:
  - Assignments     (teacher: create/grade; student: submit)
  - Grade Book      (teacher, institution_admin)

webhookEvents:
  - edu.assignment.created
  - edu.assignment.submitted
  - edu.assignment.graded
  - edu.gradebook.updated

dbTables:
  - edu_assignments
  - edu_assignment_attachments
  - edu_assignment_rubrics
  - edu_assignment_rubric_criteria
  - edu_submissions
  - edu_submission_attachments
  - edu_submission_grades
  - edu_gradebook_categories
  - edu_gradebook_entries
```

---

## edu-assessments

```
id:                  "edu-assessments"
name:                "Exams & Assessments"
category:            "vertical"
dependsOn:           ["edu-people", "edu-courses"]
requiredFeatureFlag: "edu:assessments"

navItems:
  - Question Bank   (teacher, institution_admin)
  - Exams           (teacher: manage; student: take)
  - Results         (teacher/institution_admin/student — filtered by role)

webhookEvents:
  - edu.exam.published
  - edu.exam.attempt.started
  - edu.exam.attempt.submitted
  - edu.exam.attempt.graded
  - edu.proctoring.flag.raised

dbTables:
  - edu_question_bank
  - edu_question_options
  - edu_exams
  - edu_exam_questions
  - edu_exam_attempts
  - edu_exam_answers
  - edu_proctoring_events
```

---

## edu-live

```
id:                  "edu-live"
name:                "Live Classes"
category:            "vertical"
dependsOn:           ["edu-people", "edu-courses"]
requiredFeatureFlag: "edu:live"

navItems:
  - Live Classes    (all roles)
  - Recordings      (teacher/institution_admin/student — filtered)

webhookEvents:
  - edu.live.session.scheduled
  - edu.live.session.started
  - edu.live.session.ended
  - edu.live.recording.ready
  - edu.live.attendance.marked

dbTables:
  - edu_live_sessions
  - edu_live_session_participants
  - edu_live_recordings
  - edu_live_attendance

externalServices:
  - 100ms.live (room management, join tokens, webhooks, recording)
```

---

## edu-messaging

```
id:                  "edu-messaging"
name:                "Messaging"
category:            "vertical"
dependsOn:           ["edu-people"]
requiredFeatureFlag: "edu:messaging"

navItems:
  - Messages / Inbox    (all roles, filtered)
  - Announcements       (linked from course pages)

webhookEvents:
  - edu.message.sent
  - edu.announcement.posted
  - edu.discussion.reply.posted

dbTables:
  - edu_channels
  - edu_channel_members
  - edu_messages
  - edu_message_attachments
  - edu_message_reads

externalServices:
  - Ably (real-time delivery; DB is source of truth)
```

---

## edu-reports

```
id:                  "edu-reports"
name:                "Reports & Analytics"
category:            "vertical"
dependsOn:           ["edu-people", "edu-courses", "edu-assignments", "edu-assessments", "edu-live"]
requiredFeatureFlag: "edu:reports"

navItems:
  - Reports             (institution_admin, teacher, manager — filtered by role)
  - My Progress         (student)
  - My Child's Progress (guardian)

adminTabs:
  - Education Reports   (super-admin — cross-tenant education metrics)

webhookEvents:
  - edu.report.generated
  - edu.report.exported

dbTables:
  - edu_report_snapshots
  - edu_report_exports

inngestFunctions:
  - edu/reports.refresh-snapshots    (nightly cron)
  - edu/reports.generate-export      (on-demand PDF/CSV generation)
  - edu/reports.send-parent-digest   (weekly cron — parent email summaries)
```

