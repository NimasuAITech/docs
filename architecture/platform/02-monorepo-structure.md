# Multi-Repo Structure

## Package Manager

**pnpm workspaces**, one per repo. The platform and each vertical are **independent git
repositories** — there is no single monorepo. Add Turborepo per-repo only when build times
become a problem (not before 6+ months of active development).

---

## Repos, siblings on disk

Every repo is checked out as a **sibling** under one parent dir so the `file:` links a vertical
uses to consume the platform (`../platform/...`) resolve:

```
NimasuMultiVentures/
├── platform/          → the platform repo (shared packages + platform modules + apps/admin + tooling)
├── learnity/          → Learnity (Education) vertical repo — owns its own apps/web
├── quickito/          → Quickito (Manufacturing) vertical repo — owns its own apps/web
├── sample-vertical/   → minimal template repo for starting a new vertical
└── docs/              → this documentation repo
```

The platform is the **library**; each vertical is a **complete application** that imports the
platform's pre-built packages and owns its own Next.js app. There is no shared `apps/web`, no
skeleton, no vendor/sync step — a vertical repo already contains a real, committed `apps/web`.

---

## What lives in `platform/`

```
platform/
├── apps/
│   ├── admin/                          # Next.js — platform operator portal (localhost:3001)
│   │   ├── app/
│   │   │   ├── login/                  # ADMIN_SECRET sign-in
│   │   │   ├── (admin)/                # Protected: dashboard, tenants (list/new/[id] tabs), modules, settings
│   │   │   ├── learnity-marketing/     # Public education landing SPA (no auth) + self-serve trial signup
│   │   │   ├── quickito-marketing/     # Public manufacturing landing SPA
│   │   │   └── api/                    # tenants (POST create + installModules), tenants/[id]/*, health
│   │   ├── lib/auth.ts                 # verifyAdminToken() using ADMIN_SECRET
│   │   └── middleware.ts               # ADMIN_SECRET cookie gate (public: /login, /*-marketing)
│   └── ai-gateway/                     # LiteLLM on Fly.io (separate deploy)
│
├── platform/                           # Installable + core platform modules
│   ├── _core/                          # Non-optional: registry, tenant, rbac
│   ├── branding/  landing-page/  audit/  feature-flags/
│   ├── file-service/  payments/  ai-gateway/  notifications/
│
├── packages/                           # Shared, pre-built @nimasu/* libraries
│   ├── db-core/                        # Platform schema + createTenantDb(schema) client factory + withTenant + migrate/reset
│   ├── types/                          # ModuleManifest, TenantContext, VerticalConfig, shared TS types
│   ├── config/                         # Zod env validation (t3-env)
│   ├── auth/                           # Better Auth server + client config
│   └── ui/                             # Shared Radix UI component library (source-transpiled)
│
├── tooling/                            # Shared ESLint/TypeScript/Tailwind configs + vertical-config/schema.json
├── package.json                        # build:shared, dev:admin, build, lint, typecheck, test, db:up
└── docker-compose.yml                  # Postgres 16 (pnpm db:up)
```

The platform **no longer contains `apps/web`**, any vertical code, or vendor/sync tooling. Its
root scripts are plain:

- `build:shared` — tsup-builds every `packages/*` + `platform/*` to `dist/`
- `dev:admin` (3001)
- `build` = `build:shared` + admin; `lint`, `typecheck`, `test`
- `db:up` — docker compose Postgres

> **Note.** The mobile app (`apps/mobile`, Expo) and the React Query hooks package
> (`packages/api-client`) were originally in `platform/` but are education-specific in
> practice, so they now live under [`learnity/`](../verticals/learnity/10-overview.md).

Every package that ships across a `file:` boundary declares `"files": ["dist"]` (or `["src"]` for
`@nimasu/ui`, which stays source-transpiled). pnpm's `file:` copy honors `files` even though
`dist/` is git-ignored — so verticals get the built output.

---

## What lives in a vertical repo (`learnity/`, `quickito/`, `sample-vertical/`)

```
learnity/
├── apps/
│   ├── web/                            # Next.js 14 App Router — a COMPLETE, committed app
│   │   ├── app/
│   │   │   ├── (marketing)/home/       # SaaS marketing page — served at / when no tenant subdomain
│   │   │   ├── (tenant-landing)/       # Tenant public landing page — served at / when tenant subdomain present
│   │   │   ├── (dashboard)/dashboard/  # This vertical's real dashboard routes (committed)
│   │   │   └── api/                    # This vertical's real API routes (committed)
│   │   ├── lib/
│   │   │   ├── active-vertical.ts      # wires the vertical's module aggregator + user resolver + settings tabs
│   │   │   ├── active-db.ts            # wires the vertical's typed db (@nimasu/edu-db)
│   │   │   ├── register-modules.ts     # imports only @/lib/active-vertical
│   │   │   ├── session.ts  tenant.ts   # cross-cutting host libs
│   │   ├── components/dashboard/       # shell UI: sidebar, header, BrandingStyle
│   │   ├── middleware.ts               # tenant resolution on every request
│   │   ├── next.config.mjs             # STATIC transpilePackages: @nimasu/ui + this vertical's own src packages
│   │   └── .env.local                  # committed
│   └── mobile/                         # (learnity only) Expo 51 + Expo Router — iOS + Android edu client
│
├── packages/
│   └── api-client/                     # (learnity only) Typed React Query hooks — consumed by apps/web + apps/mobile
│
├── src/
│   ├── modules/edu-*/                  # the vertical's module packages (edu-shared, edu-people, …, edu-reports)
│   ├── db/                             # @nimasu/edu-db — schema + drizzle migrations + seed; composes the typed client
│   ├── ui/                             # dashboard UI shared across this vertical
│   ├── index.ts                        # @nimasu/learnity aggregator (its package.json is src/package.json)
│   └── package.json                    # name: @nimasu/learnity
│
├── tooling/                            # copied from platform (tsconfig, vertical-config/schema.json)
├── learnity.vertical.json              # minimal config (see below)
├── pnpm-workspace.yaml                 # apps/web, apps/mobile, packages/*, src, src/modules/*, src/db, tooling/*
├── .npmrc                              # dedupe-peer-dependents=true
└── package.json                        # pnpm.overrides → file: platform packages + pinned React; scripts include db:studio + dev:mobile
```

> `apps/mobile` and `packages/api-client` are learnity-only today (education hooks like
> `useCourses`, `useAssignments`, `useChannels`). Other verticals (`quickito`) don't have them.

The vertical's **own** packages stay `workspace:*` inside its workspace. The **platform**
packages are pulled in from `../platform` (next section).

---

## Cross-repo dependencies: `file:` overrides + dedup

A vertical consumes the platform's 16 pre-built `@nimasu/*` packages via **pnpm `overrides`** in
its `package.json`, each mapped to `file:../platform/...`:

```jsonc
// learnity/package.json
"pnpm": {
  "overrides": {
    "react": "18.3.1", "react-dom": "18.3.1",
    "@types/react": "18.3.3", "@types/react-dom": "18.3.0",
    "@nimasu/db-core": "file:../platform/packages/db-core",
    "@nimasu/types":   "file:../platform/packages/types",
    "@nimasu/config":  "file:../platform/packages/config",
    "@nimasu/auth":    "file:../platform/packages/auth",
    "@nimasu/ui":      "file:../platform/packages/ui",
    "@nimasu/platform-branding":      "file:../platform/platform/branding",
    "@nimasu/platform-landing-page":  "file:../platform/platform/landing-page",
    "@nimasu/platform-audit":         "file:../platform/platform/audit",
    "@nimasu/platform-feature-flags": "file:../platform/platform/feature-flags",
    "@nimasu/platform-notifications": "file:../platform/platform/notifications",
    "@nimasu/platform-file-service":  "file:../platform/platform/file-service",
    "@nimasu/platform-payments":      "file:../platform/platform/payments",
    "@nimasu/platform-ai-gateway":    "file:../platform/platform/ai-gateway",
    "@nimasu/core-registry": "file:../platform/platform/_core/registry",
    "@nimasu/core-tenant":   "file:../platform/platform/_core/tenant",
    "@nimasu/core-rbac":     "file:../platform/platform/_core/rbac"
  }
}
```

`overrides` (not plain deps) is used because it rewrites specifiers before pnpm's workspace lookup,
so any `@nimasu/*` that isn't in this repo's workspace resolves to the platform `file:` link.

**`.npmrc` sets `dedupe-peer-dependents=true`** and React is pinned in `overrides`. This is
**required**: without it, `drizzle-orm` resolves to *two* peer-variant instances — one via the
platform's `@nimasu/db-core`, one via the vertical's `@nimasu/edu-db` — and their `SQL<unknown>`
types clash (private `shouldInlineParams` field), breaking every `tx.query.*` call site. One
deduped `drizzle-orm` instance is mandatory.

Registry publishing (Changesets/private registry) can replace the `file:` links later; the import
graph does not change.

---

## Vertical configuration (`<id>.vertical.json`)

Each vertical repo has one root `<id>.vertical.json` file, validated by
`tooling/vertical-config/schema.json` and typed as `VerticalConfig` in `@nimasu/types`. It is now
**minimal** — build/run scoping is handled by the per-repo pnpm scripts, not by a scoping tool:

```json
{
  "$schema": "./tooling/vertical-config/schema.json",
  "id": "learnity",
  "name": "Learnity (Education)",
  "dbSchema": "learnity",
  "dbPackage": "@nimasu/edu-db",
  "schemaFiles": ["src/db/src/schema/*.ts"],
  "featureFlags": ["edu:people", "…", "edu:reports"],
  "moduleIds": ["edu-people", "…", "edu-reports"]
}
```

It dropped the old monorepo fields (`packages`, `verticalPackages`, `migrationsDir`, `shimFile`,
`dbShimFile`, `routesDir`). The schema name is still a generate-time parameter:
`@nimasu/db-core`'s `_schema.ts` reads `VERTICAL_SCHEMA` (default `learnity`) so the same table
definitions emit into any vertical's schema — the vertical's `db:generate`/`migrate` scripts thread
that env var in. See [Data Architecture](04-data-architecture.md).

---

## Conventions

- `packages/` (platform) — always-loaded shared infrastructure. Not modules, no `manifest.ts`.
  Pre-built to `dist/` and consumed by verticals via `file:` overrides.
- `platform/` (platform) — installable platform modules; each has a `manifest.ts` implementing
  `ModuleManifest`. Core (`_core`) never imports from a vertical.
- `src/modules/*` (vertical) — the vertical's own module packages; each implements `ModuleManifest`
  and exports page UI under `src/ui/`.
- `apps/web` (vertical) — a complete Next.js app owned by the vertical. Cross-cutting host code
  (tenant middleware, auth handler, session/tenant libs, dashboard shell, branding, platform
  settings) plus this vertical's own dashboard + API routes. See
  [Vertical-Owned apps/web](11-skeleton-and-verticals.md).
- `apps/admin` (platform) — operator portal. Uses `db` directly (no `withTenant()` — it operates
  across all tenants by design).
- `apps/mobile` (learnity) — Expo 51 / React Native native client. Shares `@nimasu/ui` and
  consumes `@nimasu/api-client` (both live in the learnity repo).

## Vertical UI Pattern (RSC-as-Component)

Module pages live in the vertical's module packages under `src/ui/`, co-located with the module.
The `apps/web` route file is a thin wrapper that resolves auth/tenant and delegates:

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

Rules:
- Vertical RSC pages use `withTenant(tenantId, ...)` for all DB queries (tenantId passed as a prop,
  never read from headers).
- No `@/` alias inside vertical packages — use `@nimasu/edu-db`, `@nimasu/edu-shared`, etc.
- `requireTenantContext()` / `requireSession()` only appear in `apps/web` route files.
- Client components in vertical packages keep `"use client"` at top; Next.js propagates it through
  the import chain. Each vertical package that ships client components must be listed in the
  static `transpilePackages` array in that vertical's `apps/web/next.config.mjs`.

## Theme System

`@nimasu/ui` exports `ThemeProvider` and `ThemeToggle`. Both the vertical's `apps/web` and the
platform's `apps/admin` wrap their root layout with `ThemeProvider defaultTheme={cookieTheme}` (read
server-side via `cookies()` from next/headers). Toggle writes `document.cookie = "theme=dark"` —
persists across reloads and SSR.

Per-tenant branding colors are injected as CSS variables by `apps/web/components/BrandingStyle.tsx`
(server component) in the dashboard layout, applying `--primary` and related HSL variables on first
paint with no JS.

