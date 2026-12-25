# Development Process

## Which repo am I in?

Development spans multiple sibling repos (see
[Multi-Repo Workflow](../architecture/platform/13-multi-repo-workflow.md)). Pick the repo by what
you're changing:

| Change | Repo | Where |
|---|---|---|
| A tenant-facing feature (routes, pages, module logic, UI) | the **vertical** (`learnity`/`quickito`) | `apps/web/**`, `src/modules/*`, `src/db` |
| Mobile client (Expo/React Native) or React Query hooks | **learnity** | `apps/mobile/**`, `packages/api-client/**` |
| A shared library (`@nimasu/db-core`, `types`, `auth`, `ui`, `config`) | **platform** | `packages/*` |
| An installable platform module (branding, payments, …) | **platform** | `platform/*` |
| Operator portal | **platform** | `apps/admin` |

After changing a **platform** package you must rebuild it and relink it in the vertical (the
"platform edit loop" below) — a vertical consumes the platform's pre-built `dist/`, not its source.

## Principles

- **Schema first.** Define or update the Drizzle schema before writing any service logic or UI. Run the migration before building on top of it.
- **Module boundary.** Every new feature lives inside a platform module (`platform/*`, platform repo) or a vertical module (`src/modules/*`, vertical repo). The vertical's `apps/web` and the platform's `apps/admin` are thin hosts — no business logic belongs there.
- **One concern per session.** When working with AI assistance, scope each session to a single module or page. Broad requests produce shallow output.
- **Test what matters.** Cover `can()` permissions, `withTenant()` isolation, and webhook normalizers. Don't write snapshot tests or test framework internals.

## The platform edit loop

When you touch a platform package while working on a vertical feature:

```bash
# 1. edit in platform/packages/* (or platform/*)
cd ../platform && pnpm build:shared     # rebuild dist/ for the changed @nimasu/*
# 2. relink in the vertical
cd ../learnity && pnpm install          # picks up the refreshed file: dist/
pnpm typecheck                          # verify the vertical still compiles against it
```

If a platform change would break a vertical's types, you'll see it here — so run the vertical's
`typecheck`/`build` as part of validating any platform change.

---

## Git Branching Strategy

Each repo (`platform`, `learnity`, `quickito`, `docs`) has its **own** branches and PRs — the same
strategy applies independently in each. A change spanning platform + a vertical is two PRs (land the
platform PR first, then bump/relink in the vertical PR).

```mermaid
gitGraph
    commit id: "main (production)"
    branch staging
    checkout staging
    commit id: "staging"
    branch feature/edu-courses-ui
    checkout feature/edu-courses-ui
    commit id: "schema + migration"
    commit id: "service layer"
    commit id: "API routes"
    commit id: "UI components"
    checkout staging
    merge feature/edu-courses-ui id: "PR merge"
    checkout main
    merge staging id: "promote to production"
```

| Branch | Purpose | Merges to |
|---|---|---|
| `main` | Production. Only staging merges here. Never commit directly. | — |
| `staging` | Integration + QA. All feature PRs target this. | `main` (manual promote) |
| `feature/<scope>` | One feature or fix. Created from `staging`. | `staging` via PR |
| `hotfix/<scope>` | Production bug fix. Branch from `main`. | `main` directly, then back-merge to `staging` |

### Branch naming

```
feature/edu-courses-drag-ordering
feature/admin-tenant-branding-editor
fix/flag-override-not-clearing
hotfix/rls-policy-missing-on-submissions
```

---

## Development Workflow — Step by Step

### 1. Start from staging

```bash
# in the repo you're changing (vertical for tenant features, platform for shared code)
git checkout staging
git pull origin staging
git checkout -b feature/your-feature-name
```

### 2. Set up your environment (first time only)

```bash
# platform (siblings on disk — see 01-local-development.md)
cd platform && pnpm install && pnpm build:shared && pnpm db:up

# the vertical you're working in
cd ../learnity && pnpm install
pnpm migrate        # migrate this vertical's schema
pnpm db:seed        # seed its demo tenant
```

### 3. Start local services

```bash
# Terminal 1 — the vertical's app (in the vertical repo)
pnpm dev

# Terminal 2 — admin portal, if your feature touches it (in the platform repo)
cd ../platform && pnpm dev:admin

# Terminal 3 — Inngest, if your feature uses background jobs
npx inngest-cli@latest dev -u http://localhost:3000/api/inngest
```

### 4. Make your changes

Follow the layer order (paths are in the vertical repo unless noted):

```
1. DB schema (src/db/src/schema/)
       ↓
2. Migration (pnpm db:generate  →  add RLS  →  pnpm migrate)
       ↓
3. Service / module logic (src/modules/<module>/  — or platform/* in the platform repo)
       ↓
4. API route (apps/web/app/api/**  — or apps/admin/app/api/ in the platform repo)
       ↓
5. UI RSC + client components (src/modules/<module>/src/ui/)
       ↓
6. Route file (apps/web/app/(dashboard)/dashboard/<route>/page.tsx)
       ↓
7. Tests
```

**Vertical UI layer detail:**

Feature pages live in the vertical's module package (`src/modules/<module>/src/ui/`). The route file
under `apps/web/app/(dashboard)/dashboard/<route>/` is a 5–10 line wrapper that resolves auth/tenant
and delegates — a real, committed file (no sync):

```tsx
// learnity/apps/web/app/(dashboard)/dashboard/courses/page.tsx
import { requireTenantContext } from "@/lib/tenant";
import { requireSession } from "@/lib/session";
import { can } from "@nimasu/edu-shared";
import { CoursesPage } from "@nimasu/edu-courses/ui";

export default async function Page() {
  const tenant = await requireTenantContext();
  const { eduUser, session } = await requireSession();
  return (
    <CoursesPage
      tenantId={tenant.id}
      userId={session!.user.id}
      isTeacher={can(eduUser, "edu:course:create")}
    />
  );
}
```

Rules for vertical UI components:
- Use `@nimasu/edu-db`, `@nimasu/edu-shared` etc. — never `@/` alias (that's `apps/web` only)
- Call `withTenant(tenantId, ...)` directly — `tenantId` is passed as a prop by the wrapper
- `"use client"` at top of any client component — Next.js propagates through the import chain, and
  the package must be in `apps/web/next.config.mjs`'s static `transpilePackages`
- `notFound()` / `redirect()` from `next/navigation` are safe inside vertical RSCs

Never skip step 2 — don't write service logic against a schema that hasn't been migrated.

### 5. Check your work

```bash
# in the vertical repo (rebuild platform first if you changed a platform package)
pnpm typecheck          # no TypeScript errors
pnpm lint               # no ESLint violations
pnpm test               # unit tests pass (run in whichever repo holds the code)
pnpm build              # the vertical's apps/web builds clean
```

### 6. Commit

```bash
git add <specific files>    # never git add -A blindly
git commit -m "feat(edu-courses): add drag-and-drop section ordering"
```

Commit message format: `type(scope): description`

| Type | When |
|---|---|
| `feat` | New feature |
| `fix` | Bug fix |
| `refactor` | Code change with no behaviour change |
| `test` | Adding or fixing tests |
| `docs` | Documentation only |
| `chore` | Build, deps, config |
| `schema` | DB schema or migration changes |

### 7. Push and open PR

```bash
git push -u origin feature/your-feature-name
# Open PR → target branch: staging (NOT main)
```

PR title follows the same `type(scope): description` format.
Every PR requires: typecheck ✓ lint ✓ unit tests ✓ build ✓ before merge.

---

## Adding a New Feature — Decision Tree

```mermaid
flowchart TD
    Start["New feature idea"] --> Q1{"Is it a user-facing<br/>feature for tenants?"}

    Q1 -->|Yes| Q2{"Does it touch data<br/>that is per-tenant?"}
    Q2 -->|Yes| Schema["1. Add DB table(s) to the vertical's src/db/src/schema/<br/>with tenant_id + RLS"]
    Q2 -->|No| Service

    Schema --> Migrate["2. pnpm db:generate && pnpm migrate (in the vertical)"]
    Migrate --> Module["3. Write service logic + UI inside<br/>src/modules/&lt;module&gt;/ (or platform/* for shared)"]
    Module --> Service["4. Add API route in apps/web/app/api/ (or apps/admin/app/api/)"]
    Service --> UI["5. Add RSC + client components in src/modules/&lt;module&gt;/src/ui/"]
    UI --> Wrapper["6. Add the route file in apps/web/app/(dashboard)/dashboard/ (committed)"]
    Wrapper --> Manifest["7. Update ModuleManifest if new nav items"]

    Q1 -->|No| Q3{"Is it an operator<br/>admin capability?"}
    Q3 -->|Yes| AdminAPI["Add API route in platform apps/admin/app/api/<br/>Add page in apps/admin/app/(admin)/"]
    Q3 -->|No| Q4{"Is it platform infra<br/>(auth, billing, caching)?"}
    Q4 -->|Yes| PlatformMod["Add to platform/* module or packages/* (platform repo) → build:shared"]
    Q4 -->|No| Docs["Update docs/ only"]
```

---

## Adding a New Platform Module

A platform module is an independently installable feature (like branding, payments, notifications).
It lives in the **platform** repo under `platform/`, is pre-built by `build:shared`, and is consumed
by verticals via `file:` overrides.

### File structure

```
platform/your-module/          (in the platform repo)
├── src/
│   ├── index.ts          # public API exports
│   ├── schema.ts         # Drizzle table definitions
│   ├── service.ts        # core logic functions
│   └── manifest.ts       # ModuleManifest implementation
├── package.json          # name: "@nimasu/platform-your-module", files: ["dist"]
└── tsconfig.json
```

### Checklist

- [ ] `manifest.ts` implements `ModuleManifest` with `id`, `name`, `version`, `category: "platform"`
- [ ] All DB tables have `tenant_id uuid NOT NULL` and RLS enabled
- [ ] `onInstall` hook creates any per-tenant seed data needed
- [ ] `onUninstall` hook cleans up or marks tenant data as archived
- [ ] Schema exported from `@nimasu/db-core`'s platform schema barrel (`packages/db-core/src/schema/platform/index.ts`)
- [ ] `pnpm build:shared` produces the module's `dist/`
- [ ] Each vertical that uses it adds a `file:../platform/platform/your-module` entry to `pnpm.overrides`
- [ ] The module is included in the vertical's aggregator (`src/index.ts`) + `apps/web/lib/active-vertical.ts` — not by editing host code directly
- [ ] At least one unit test for the core service function

### manifest.ts pattern

```typescript
import type { ModuleManifest } from "@nimasu/types";

export const yourModuleManifest: ModuleManifest = {
  id: "your-module",
  name: "Your Module",
  version: "0.1.0",
  category: "platform",
  dependsOn: [],                        // other module IDs required first
  requiredFeatureFlag: "your:module",   // omit if always available
  navItems: [
    { id: "your-module", label: "Your Feature", href: "/your-feature", icon: "Icon" }
  ],
  onInstall: async (tenantId) => {
    // seed per-tenant config rows if needed
  },
  onUninstall: async (tenantId) => {
    // clean up or archive tenant data
  },
};
```

---

## Adding a New Education Module

Education modules live in the **learnity** repo under `src/modules/`. Each depends on `edu-people`
at minimum.

### File structure

```
learnity/src/modules/your-module/
├── src/
│   ├── index.ts              # server-side query helpers (public API)
│   ├── manifest.ts           # ModuleManifest implementation
│   └── ui/
│       ├── index.ts          # barrel: exports all page components
│       ├── YourPage.tsx      # RSC — props: { tenantId, userId, isTeacher }
│       └── YourClient.tsx    # "use client" — interactive parts
├── package.json              # name: "@nimasu/your-module", exports: "./ui"
└── tsconfig.json             # extends @nimasu/tsconfig/react.json
```

### Checklist

- [ ] Package created in `learnity/src/modules/your-module/`
- [ ] `package.json` exports map includes `"./ui": "./src/ui/index.ts"`
- [ ] `tsconfig.json` extends `@nimasu/tsconfig/react.json` (not `base.json`)
- [ ] `@types/react` and `@types/node` added to devDependencies
- [ ] Package added to `learnity/apps/web/package.json` as a `workspace:*` dep
- [ ] Package added to `learnity/apps/web/next.config.mjs`'s static `transpilePackages`
- [ ] All permissions defined by extending `can()` in `src/modules/edu-shared/src/permissions.ts` — never inline in the module
- [ ] All DB tables have `tenant_id uuid NOT NULL`
- [ ] Schema exported from the vertical db package's `src/db/src/schema/index.ts`
- [ ] `manifest.ts` lists `dependsOn: ["edu-people"]` (and any other deps)
- [ ] Module added to the aggregator `src/index.ts` (surfaced via `apps/web/lib/active-vertical.ts`)
- [ ] Route file created in `apps/web/app/(dashboard)/dashboard/<route>/page.tsx` (committed)
- [ ] Unit tests cover all new `can()` permission rules

---

## Adding a New Admin Portal Feature

Features visible only to the platform operator go in `apps/admin`.

### Checklist

- [ ] API route added to `apps/admin/app/api/`
- [ ] Route reads `admin_token` cookie via `verifyAdminToken()` from `apps/admin/lib/auth.ts`
- [ ] DB queries use `db` directly (no `withTenant()`) — cross-tenant access is intentional here
- [ ] Page added to `apps/admin/app/(admin)/` (auto-protected by middleware)
- [ ] If it modifies tenant-scoped data, call `invalidateTenantCache()` after mutation

---

## Adding a New API Route in apps/web

Tenant-facing API routes live in the vertical's own `apps/web/app/api/**` (committed). They must:

1. Resolve the tenant from the request header `x-tenant-id` (set by middleware)
2. Wrap all DB calls in `withTenant(tenantId, ...)`
3. Validate the authenticated user with Better Auth before any data access
4. Return appropriate HTTP status codes (not always 200)

```typescript
// learnity/apps/web/app/api/edu/courses/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db, withTenant } from "@nimasu/edu-db";
import { eduCourses } from "@nimasu/edu-db";
import { auth } from "@nimasu/auth/server";

export async function GET(req: NextRequest) {
  const tenantId = req.headers.get("x-tenant-id");
  if (!tenantId) return NextResponse.json({ error: "No tenant" }, { status: 400 });

  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const courses = await withTenant(tenantId, () =>
    db.select().from(eduCourses)
  );
  return NextResponse.json(courses);
}
```

---

## Code Review Checklist

Before marking a PR ready for review:

**Correctness**
- [ ] All DB queries in the vertical's `apps/web` are inside `withTenant()`
- [ ] No tenant data leakage between tenants (test with two test tenants)
- [ ] Permissions checked via `can()` before any data mutation
- [ ] AI calls go through `platform/ai-gateway` — no direct LLM API calls
- [ ] File uploads go through `platform/file-service` — no direct R2/Mux calls

**Quality**
- [ ] `pnpm typecheck` passes with zero errors
- [ ] `pnpm lint` passes with zero warnings
- [ ] `pnpm test` passes
- [ ] No `console.log` left in production code paths
- [ ] No hardcoded tenant IDs, user IDs, or secrets

**Security**
- [ ] No SQL injection (always use Drizzle's parameterised queries — never string interpolation)
- [ ] No XSS (`dangerouslySetInnerHTML` only for sanitised content)
- [ ] User-supplied slugs/domains validated before use (slugify function, domain regex)
- [ ] File uploads validated for type and size before storage

**Documentation**
- [ ] New env vars added to `.env.example` with a comment
- [ ] New module added to the repo's `CLAUDE.md` layout section if significant
- [ ] New API endpoints documented (at minimum: method, path, auth requirement, request/response shape)

