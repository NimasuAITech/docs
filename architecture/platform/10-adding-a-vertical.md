# New Vertical (from the sample repo)

This guide walks through creating a new vertical repo — e.g. `newvertical` — by cloning the
`sample-vertical` template. It assumes the `platform` repo and at least the reference vertical
(`learnity`) already exist as **siblings** on disk.

## What "a vertical" means here

A vertical is an **independent git repo that is a complete application**:

- **One Postgres schema** that bundles a *copy* of the platform base tables (tenants, users, auth,
  billing, branding, audit, notifications, …) **plus** that vertical's own module tables. There are
  **no cross-schema FKs** — each schema is complete and independent. Platform data is not shared
  across verticals (a tenant/user in `learnity` is distinct from one in `newvertical`).
- **Its own `apps/web`** — a full Next.js 14 app it owns and commits (routes, host libs, config).
- **Its own module + db packages** under `src/`, plus a small aggregator (`@nimasu/newvertical`).
- It consumes the platform's pre-built `@nimasu/*` packages via `file:` overrides to `../platform`.

The schema name is a **generate-time parameter**: `@nimasu/db-core`'s `_schema.ts` reads
`VERTICAL_SCHEMA` (default `learnity`) and calls `pgSchema(VERTICAL_SCHEMA)`. All schema files
import the same schema object, so the *identity* is stable while the underlying PG schema name is
whatever `VERTICAL_SCHEMA` the process was started with. The vertical's `db:generate`/`migrate`
scripts set that env var.

> **Coexistence boundary.** One process targets one vertical schema at a time — clean for "deploy
> each vertical as its own app." Running *both* verticals live in the *same* database from the
> *same* process is out of scope for the current design.

---

## The sample template

`sample-vertical/` is a minimal, working vertical repo with one example module and a db package. It
has the exact shape you want: `apps/web` (its own), `src/modules/sample-*`, `src/db`, `src/index.ts`
aggregator, `sample.vertical.json`, `.npmrc`, `pnpm-workspace.yaml`, and a `package.json` whose
`pnpm.overrides` point at `../platform`. Start every new vertical by copying it.

---

## Step-by-step: adding `newvertical`

### 1. Clone the template as a sibling of `platform`

```bash
cd NimasuMultiVentures
cp -R sample-vertical newvertical      # (or clone the sample repo)
cd newvertical
```

Keep it a sibling of `platform/` — the `file:../platform/...` overrides depend on that layout.

### 2. Rename ids and scopes

Rename `sample` → `newvertical` and the `@nimasu/sample-*` scope → your scope throughout:

- `package.json` → `"name": "newvertical"`
- `src/package.json` → `"name": "@nimasu/newvertical"` (the aggregator)
- `src/modules/sample-*` → `src/modules/nv-*` (`@nimasu/nv-module-a`, …)
- `src/db/package.json` → `"name": "@nimasu/nv-db"`
- rename `sample.vertical.json` → `newvertical.vertical.json` and set its `dbSchema`

### 3. Point `pnpm.overrides` at the platform (16 packages) + pin React

Confirm/adjust `newvertical/package.json` so every platform `@nimasu/*` resolves to
`file:../platform/...` and React is pinned. The vertical's **own** packages stay `workspace:*`:

```jsonc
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

Keep the template's **`.npmrc`** with `dedupe-peer-dependents=true` (required — see
[Multi-Repo Structure › dedup](02-monorepo-structure.md#cross-repo-dependencies-file-overrides--dedup)).
Keep `pnpm-workspace.yaml` listing `apps/web`, `src`, `src/modules/*`, `src/db`, `tooling/*`.

### 4. Fill in `newvertical.vertical.json`

The config is minimal:

```json
{
  "$schema": "./tooling/vertical-config/schema.json",
  "id": "newvertical",
  "name": "New Vertical",
  "dbSchema": "newvertical",
  "dbPackage": "@nimasu/nv-db",
  "schemaFiles": ["src/db/src/schema/*.ts"],
  "featureFlags": ["nv:module-a", "nv:module-b"],
  "moduleIds": ["nv-module-a", "nv-module-b"]
}
```

`dbSchema` is the new schema name (lowercase, `^[a-z][a-z0-9_]*$`). `featureFlags` must be a subset
of the keys defined in `FEATURE_FLAGS` in `@nimasu/types` (add yours there in the platform repo, then
re-`build:shared`).

### 5. Create the vertical's db package + schema

`src/db` (`@nimasu/nv-db`) composes the typed client from platform + its own tables — see
[Build & Packaging › Database split](12-build-and-packaging.md#database-split). Add tables under
`src/db/src/schema/*.ts`. Each table uses the shared schema object (imported from
`@nimasu/db-core/schema`, resolving to `VERTICAL_SCHEMA` at generate time) and may reference platform
tables (`tenants`, `users`) from the same import:

```ts
import { learnity, tenants } from "@nimasu/db-core/schema";  // learnity = pgSchema(VERTICAL_SCHEMA)
import { text, uuid, timestamp } from "drizzle-orm/pg-core";

export const nvThings = learnity.table("nv_things", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
```

`src/db/src/index.ts` calls `createTenantDb({ ...platformSchema, ...nvSchema })` and exports the typed
`db`/`withTenant` + all tables; it owns `drizzle.config.ts`, migration output under `src/db/drizzle`,
and `seed.ts`. Mirror `learnity/src/db`. Export tables from the db package's `schema/index.ts` barrel.
(The platform base tables are shared *source* — the same definitions are emitted into your schema at
generate time; you do **not** copy the platform `.ts` files.)

### 6. Create the module packages + manifests + aggregator

Under `src/modules/`, create each module package (`nv-module-a`, …) with a `ModuleManifest` exported
from its `src/index.ts` (and page UI under `src/ui/`). A shared `nv-shared` package holds the
`can(user, action)` permission function — the **single source of truth** for this vertical's
permissions; never define permissions inside individual modules. Then wire the aggregator
`src/index.ts` (whose package.json is `src/package.json`, `@nimasu/newvertical`):

```ts
import { nvModuleAManifest } from "./modules/nv-module-a/src";
import { nvModuleBManifest } from "./modules/nv-module-b/src";

export const newVerticalModules = [nvModuleAManifest, nvModuleBManifest];
```

Each manifest that gates behind a flag sets `requiredFeatureFlag` to one of the keys in step 4.

### 7. Own your `apps/web`

Your repo already contains a complete `apps/web` (from the template). Wire it to your vertical:

- **`apps/web/lib/active-vertical.ts`** — a real, committed TS file. Export `ACTIVE_VERTICAL`,
  `activeVerticalModules` (your aggregator), `verticalSettingsTabs`, and
  `resolveVerticalUsers(tenantUser, tenantId)`. `register-modules.ts` / `session.ts` import **only**
  `@/lib/active-vertical`, so the host never references a vertical package name directly.
- **`apps/web/lib/active-db.ts`** — imports your typed db directly (`@nimasu/nv-db`).
- **`apps/web/app/(dashboard)/dashboard/**`** + **`apps/web/app/api/**`** — your real route files
  (thin wrappers that resolve auth/tenant and delegate to `@nimasu/<pkg>/ui`). No sync — you commit
  them.
- **`apps/web/next.config.mjs`** — set a **static** `transpilePackages` list: `@nimasu/ui` plus each
  of your own source packages (`@nimasu/newvertical`, `@nimasu/nv-shared`, every `@nimasu/nv-*`
  module, `@nimasu/nv-db`). Platform packages are pre-built and need no transpiling.

See [Vertical-Owned apps/web](11-skeleton-and-verticals.md).

### 8. Migration (with CREATE SCHEMA prepend) + RLS

Generate against your schema:

```bash
pnpm db:generate       # VERTICAL_SCHEMA=newvertical drizzle-kit generate (writes src/db/drizzle)
```

**drizzle-kit does not emit `CREATE SCHEMA`.** Prepend it by hand to the top of the generated
`0000_*.sql`:

```sql
CREATE SCHEMA IF NOT EXISTS "newvertical";--> statement-breakpoint
```

RLS is journal-tracked (see [Local Development](../../engineering/01-local-development.md)). Add an
`ENABLE ROW LEVEL SECURITY` + `tenant_isolation` policy for every tenant-scoped table — both the
platform base tables and your own — qualified to `"newvertical".*`, as a `0001_enable_rls.sql`
registered in the folder's `meta/_journal.json`:

```sql
ALTER TABLE "newvertical"."nv_things" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY tenant_isolation ON "newvertical"."nv_things"
  USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid);
```

### 9. Install, build, migrate, run

```bash
# in ../platform (produces dist/ for all @nimasu/*; re-run after changing a platform package)
pnpm install && pnpm build:shared

# in newvertical/
pnpm install            # links platform packages via file: overrides
pnpm typecheck
pnpm build              # next build of your own apps/web
pnpm migrate            # apply your db package's migrations against the newvertical schema
pnpm db:seed            # seed your demo tenant
pnpm dev                # your apps/web on http://localhost:3000
```

---

## Checklist

1. Clone `sample-vertical` as a sibling of `platform`; rename ids/scopes (`sample`→`newvertical`,
   `@nimasu/sample-*`→your scope, `dbSchema`).
2. `pnpm.overrides` → `file:../platform/...` for all 16 platform packages + pinned React; keep
   `.npmrc` (`dedupe-peer-dependents=true`) and `pnpm-workspace.yaml`.
3. Fill `newvertical.vertical.json` (`id`, `name`, `dbSchema`, `dbPackage`, `schemaFiles`,
   `featureFlags`, `moduleIds`); add flag keys to `FEATURE_FLAGS` in `@nimasu/types` (platform).
4. `src/db` (`@nimasu/nv-db`): tables using the shared schema import, `createTenantDb`, drizzle
   config, seed.
5. `src/modules/*` packages (with `src/ui/` pages) + `nv-shared` (single-source `can()`) + aggregator
   `src/index.ts`.
6. Own `apps/web`: `lib/active-vertical.ts`, `lib/active-db.ts`, real dashboard + api routes, static
   `transpilePackages`.
7. Generate `0000` (prepend `CREATE SCHEMA IF NOT EXISTS "newvertical";`) + `0001_enable_rls.sql`
   qualified to `"newvertical".*`, registered in `meta/_journal.json`.
8. `pnpm build:shared` (in ../platform) → `pnpm install && pnpm typecheck && pnpm build && pnpm migrate
   && pnpm db:seed && pnpm dev` — verify green.

---

## No scoping tool anymore

There is **no `scripts/vertical.mjs`**, no `pnpm vertical:*` scoping, no sync/vendor step. A vertical
repo *is* one vertical, so its plain scripts (`dev`, `build`, `typecheck`, `migrate`, `db:generate`,
`db:seed`, `build:shared`) act on that vertical directly. See
[Multi-Repo Workflow](13-multi-repo-workflow.md).

