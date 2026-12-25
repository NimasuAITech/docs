# People

> **Module required:** `edu-people` must be installed on your tenant. If the People link is missing from the sidebar, ask your institution admin to install it via Admin Portal → Modules.

---

## Overview Page

Navigate to **People** in the sidebar. You see four category cards:

```
┌────────────────────────────────────────────────────┐
│  People                                            │
├────────────────────────────────────────────────────┤
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌─────┐│
│  │ Students │  │ Teachers │  │ Classes  │  │Guard││
│  │    28    │  │    6     │  │    3     │  │  4  ││
│  └──────────┘  └──────────┘  └──────────┘  └─────┘│
└────────────────────────────────────────────────────┘
```

Click a card to navigate to that section.

---

## Students

**Path:** `/dashboard/people/students`

Displays a table of all student profiles in the tenant:

| Column | Description |
|---|---|
| Name | Student's full name |
| Grade | Grade level (e.g. "Grade 10") |
| Enrollment No. | Unique student identifier |
| Email | Account email address |

### Adding a Student

1. Click **+ Add Student**
2. Fill in the form:
   - First name, Last name, Email address
   - Grade level (free text, e.g. "Grade 10")
   - Enrollment number (optional — auto-generated if blank)
3. Click **Create Student**

The student account is created, assigned the `student` edu role, and given a student profile. They can sign in immediately with the email you entered (a temporary password reset link is sent if email is configured).

> **Note:** If the user account with that email already exists, the system adds the `student` role to the existing account rather than creating a duplicate.

---

## Teachers

**Path:** `/dashboard/people/teachers`

Table of teacher profiles:

| Column | Description |
|---|---|
| Name | Teacher's full name |
| Subjects | Subjects the teacher handles |
| Bio | Short professional summary |
| Email | Account email |

### Adding a Teacher

1. Click **+ Add Teacher**
2. Fill in:
   - First name, Last name, Email
   - Subjects (comma-separated, e.g. "Math, Science")
   - Bio (optional)
3. Click **Create Teacher**

---

## Classes

**Path:** `/dashboard/people/classes`

Displays a grid of class cards. Each card shows:
- Class name
- Description (if set)
- Member count (students + teachers)

### Creating a Class

1. Click **+ New Class**
2. Enter a class name and optional description
3. Click **Create**

### Class Detail

Click a class card to open `/dashboard/people/classes/[id]`:

```
┌────────────────────────────────────────────────┐
│  Math Grade 10 — 2025/26                       │
│  "Core mathematics for Grade 10 students"      │
├────────────────────────────────────────────────┤
│  Teachers                                      │
│  Taylor Teacher  ·  subjects: Math, Science    │
│  [ + Add Teacher ]                             │
├────────────────────────────────────────────────┤
│  Students                                      │
│  Sam Student · Grade 10 · STU-2025-001         │
│  [ + Add Student ]                             │
└────────────────────────────────────────────────┘
```

Click **+ Add Teacher** or **+ Add Student** to open a modal where you can search for an existing user by name or email and add them to the class.

---

## Guardians

**Path:** `/dashboard/people/guardians`

Guardians can view the progress of students linked to them. Guardian–student links are managed by institution admins.

> Guardians management UI is coming in a future release. Currently guardians are linked manually via the Admin Portal database tools.

