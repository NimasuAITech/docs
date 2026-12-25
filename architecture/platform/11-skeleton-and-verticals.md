# Vertical-Owned apps/web

## Context

There is **no shared skeleton and no vendor/sync step** anymore. Each vertical repo (`learnity` =
education, `quickito` = manufacturing, `sample-vertical` = template) **owns a complete `apps/web`** —
a real Next.js 14 App Router application, committed in that repo, with real route files. The
cross-cutting host concerns (tenant resolution, auth, dashboard shell, branding, platform settings)
and the vertical's own dashboard + API routes live side-by-side in that one app.

A vertical's `apps/web` imports the platform's pre-built `@nimasu/*` packages as ordinary
dependencies (via `file:../platform/...` overrides — see
[Multi-Repo Structure](02-monorepo-structure.md)) and its own module + db packages as `workspace:*`.
By construction, an app contains **only** its own vertical's code — separation is now trivial and
static, not something a build step has to enforce.

```mermaid
graph TB
    subgraph App["learnity/apps/web (the vertical's own complete app)"]
        MW["middleware.ts<br/>tenant resolution"]
        Shell["dashboard shell<br/>sidebar · header · BrandingStyle"]
        Auth["auth handler · session.ts · tenant.ts"]
        PlatSettings["platform settings<br/>general · branding · members · billing · audit"]
        Routes["app/(dashboard)/dashboard/**<br/>+ app/api/** (this vertical's real routes)"]
        AV["lib/active-vertical.ts<br/>lib/active-db.ts (real, committed)"]
    end
    subgraph Platform["../platform (pre-built deps via file: overrides)"]
        Pkgs["@nimasu/db-core · types · auth · ui · platform-*"]
    end
    subgraph Src["learnity/src (workspace:* packages)"]
        Mods["modules/edu-* (+ src/ui/ pages)"]
        DB["src/db (@nimasu/edu-db)"]
        Agg["src/index.ts (@nimasu/learnity aggregator)"]
    end
    AV -.imports.-> Agg
    AV -.imports.-> DB
    Routes -.delegate to.-> Mods
    App -.deps.-> Pkgs
```

---

## What `apps/web` contains

| Concern | Provided by the vertical's `apps/web` |
|---|---|
| Tenant middleware, auth handler, `lib/session.ts`, `lib/tenant.ts` | host code in `apps/web` |
| Dashboard shell (sidebar/header/breadcrumbs), branding, providers, telemetry | `apps/web/components` |
| Platform settings (`/settings`: branding, members, billing, audit), `/profile`, `/modules` | `apps/web` routes |
| Sign-in, `api/{auth,files,health,telemetry,v1,webhooks}` | `apps/web` routes |
| This vertical's dashboard routes (`app/(dashboard)/dashboard/**`) | `apps/web` routes (committed) |
| This vertical's API routes (`app/api/**`) | `apps/web` routes (committed) |
| Module manifests, permissions, data functions, page UI | vertical packages (`src/modules/*`) |
| Module aggregator + user resolver + settings tabs | `apps/web/lib/active-vertical.ts` |
| Typed db (`db`/`withTenant`) wiring | `apps/web/lib/active-db.ts` → `@nimasu/edu-db` |

The host libs `lib/register-modules.ts`, `lib/session.ts`, and `settings/layout.tsx` import **only**
`@/lib/active-vertical` — never a specific vertical package name — so the wiring is centralized in one
file even though everything is committed.

---

## The two wiring files (real, committed TS)

### `lib/active-vertical.ts`

```ts
// learnity/apps/web/lib/active-vertical.ts
import { learnityVerticalModules } from "@nimasu/learnity";
import { toEduUser } from "@nimasu/edu-shared";
import type { TenantUser, EduUser, QkUser } from "@nimasu/types";

export const ACTIVE_VERTICAL = "learnity";
export const activeVerticalModules = learnityVerticalModules;
export const verticalSettingsTabs = [{ label: "School Profile", href: "/dashboard/settings/school" }];
export async function resolveVerticalUsers(tenantUser: TenantUser, tenantId: string): Promise<{ eduUser: EduUser; qkUser: QkUser }> {
  const eduUser = await toEduUser(tenantUser, tenantId);
  return { eduUser, qkUser: { ...tenantUser, qkRoles: [] } };
}
```

### `lib/active-db.ts`

```ts
// learnity/apps/web/lib/active-db.ts — wires the vertical's typed db directly
export { db, withTenant } from "@nimasu/edu-db";
```

Both are **real files** you edit and commit — syntax-highlighted, typechecked in place, no escaping,
no generation.

---

## Route files delegate to vertical UI

A dashboard route file fetches via the host's `@/lib` helpers and delegates to the vertical
package's UI:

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

---

## Transpiling: static `transpilePackages`

`apps/web/next.config.mjs` declares a **static** `transpilePackages` list = `@nimasu/ui` plus the
vertical's own source packages. Platform packages arrive pre-built (`dist/`) and need no transpiling:

```js
// learnity/apps/web/next.config.mjs
transpilePackages: [
  "@nimasu/ui",
  "@nimasu/learnity",
  "@nimasu/edu-shared",
  "@nimasu/edu-people", "@nimasu/edu-courses", "@nimasu/edu-assignments",
  "@nimasu/edu-assessments", "@nimasu/edu-live", "@nimasu/edu-messaging", "@nimasu/edu-reports",
  "@nimasu/edu-db",
],
```

---

## One process = one vertical

A running `apps/web` serves exactly one vertical — the repo it lives in. Its Postgres schema is that
vertical's (`VERTICAL_SCHEMA`, defaulting to the repo's `dbSchema` — see
[Data Architecture](04-data-architecture.md)). Switching verticals is just switching repos:

```bash
cd learnity && pnpm dev      # education app on :3000
cd ../quickito && pnpm dev   # manufacturing app on :3000
```

No re-sync, no `.next` clearing, no scoping tool.

---

## Why this design

- **True separation by construction** — a `quickito` build ships zero `@nimasu/edu-*` code, and vice
  versa, because that code simply isn't in the repo. Nothing has to prune it.
- **A vertical is a cohesive, self-contained app** — its routes, host wiring, modules, and db all
  live in one repo you can reason about and deploy on its own.
- **Platform is a library** — one set of pre-built `@nimasu/*` packages consumed by every vertical
  via `file:` overrides; changing the platform is a rebuild + reinstall, not a fork.

## Trade-offs

- The host code in `apps/web` (middleware, shell, settings, auth routes) is **duplicated per
  vertical repo**. It's authored in the platform's reference/`sample-vertical` and copied into each
  vertical; keep the copies in sync when you change host behavior (see
  [Multi-Repo Workflow](13-multi-repo-workflow.md)).
- Running **both** verticals against the same DB from the same process remains out of scope
  (documented coexistence boundary).

