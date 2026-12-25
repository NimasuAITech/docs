# 13 — Multi-Repo Workflow (Platform + Vertical Repos)

The platform and each vertical live in **separate git repositories**, siblings on disk:

```
NimasuMultiVentures/
  platform/          → the platform repo (shared packages + platform modules + admin/mobile + tooling)
  learnity/          → Learnity (Education) vertical repo — owns its own apps/web
  quickito/          → Quickito (Manufacturing) vertical repo — owns its own apps/web
  sample-vertical/   → minimal template repo for starting a new vertical
  docs/              → this documentation repo
```

There is **no monorepo** and **no shared skeleton**. The platform is a library; each vertical is a
complete application that owns its own `apps/web` and consumes the platform's pre-built packages.

## What lives where

### `platform/`
- `packages/*` — shared, pre-built `@nimasu/*` packages: `types`, `config`, `auth`, `db-core`,
  `ui`.
- `platform/*` + `platform/_core/*` — installable + core platform modules (branding, audit,
  feature-flags, notifications, file-service, payments, ai-gateway, registry, tenant, rbac).
- `apps/admin` (operator portal, `/learnity-marketing` + `/quickito-marketing`),
  `apps/ai-gateway`.
- `tooling/*` (incl. `vertical-config/schema.json`), `docker-compose.yml` (`db:up`).
- **No `apps/web`, no vertical code, no `apps/mobile`, no `packages/api-client`, no vendor/sync
  tooling.**
- Publishes the `@nimasu/*` packages as pre-built `dist/` (tsup). Each declares `files: ["dist"]`
  (or `["src"]` for `@nimasu/ui`) so a `file:` install copies the built output across the repo
  boundary.

### `learnity/`, `quickito/`, `sample-vertical/` (each an independent repo)
- Its own **complete `apps/web`** (real, committed routes + host libs + `next.config.mjs` with a
  static `transpilePackages`; `lib/active-vertical.ts` + `lib/active-db.ts` wiring).
- Learnity additionally owns **`apps/mobile`** (Expo 51 iOS/Android) and
  **`packages/api-client`** (typed React Query hooks: `useCourses`, `useAssignments`,
  `useChannels`, `useNotifications`, …) — these are education-specific.
- `src/modules/*` — the vertical's module packages + `src/index.ts` aggregator
  (`@nimasu/learnity` / `@nimasu/quickito`).
- `src/db` — its own DB package (`@nimasu/edu-db` / `@nimasu/qk-db`): schema, migrations, seed,
  `drizzle.config.ts`, composing the typed client from `{...platform, ...vertical}`.
- `<id>.vertical.json` (minimal: `id`, `name`, `dbSchema`, `dbPackage`, `schemaFiles`,
  `featureFlags`, `moduleIds`).
- A copy of `tooling/*` (kept in sync with platform).

## Cross-repo dependency model (`file:` links)

Each vertical consumes the platform's 16 pre-built packages via **pnpm `overrides`** in its
`package.json`, pointing every platform `@nimasu/*` at `file:../platform/...`:

```jsonc
// learnity/package.json
"pnpm": {
  "overrides": {
    "react": "18.3.1", "react-dom": "18.3.1",
    "@types/react": "18.3.3", "@types/react-dom": "18.3.0",
    "@nimasu/db-core": "file:../platform/packages/db-core",
    "@nimasu/types":   "file:../platform/packages/types",
    // …all 16 platform packages…
  }
}
```

- The vertical's own packages stay `workspace:*` (resolved within its own workspace).
- `overrides` (not plain deps) is used because it rewrites specifiers before pnpm's workspace
  lookup — so any `@nimasu/*` not in this repo's workspace resolves to the platform `file:` link.
- **`.npmrc` sets `dedupe-peer-dependents=true`** and React is pinned. This is essential: without
  it, `drizzle-orm` resolves to *two* peer-variant instances (one via the platform's `db-core`, one
  via the vertical's db package) and their `SQL<unknown>` types clash (private `shouldInlineParams`),
  breaking every `tx.query.*` call site. One deduped `drizzle-orm` instance is required.

Registry publishing (Changesets/private registry) can replace the `file:` links later; the import
graph does not change.

## No vendor, no sync

The old model (platform owned a skeleton `apps/web` that verticals vendored + synced route stubs
into at build time via `scripts/vertical.mjs`) is **gone**. There is no `scripts/vertical.mjs`, no
`PLATFORM_DIR`, no `vertical-transpile.json`, no `@generated-by` markers, no `.next`-clearing dance.

Each vertical **owns** a complete `apps/web` in its repo (real committed route files). A build of
`learnity/` produces a `.next` with zero `qk-*`/quickito code and vice-versa, because that code is
simply not in the repo — no build step has to prune it. See
[Vertical-Owned apps/web](11-skeleton-and-verticals.md).

## Common commands

```bash
# in ../platform (first, and after changing any platform package)
pnpm install
pnpm build:shared       # tsup dist/ for all pre-built @nimasu/*
pnpm dev:admin          # operator portal on :3001
pnpm db:up              # docker compose Postgres

# in a vertical repo (learnity/ or quickito/)
pnpm install            # links platform packages via file: overrides
pnpm build:shared       # convenience: runs `pnpm -C ../platform build:shared`
pnpm typecheck          # pnpm -r typecheck
pnpm build              # pnpm --filter @nimasu/web build (this vertical's own apps/web)
pnpm dev                # pnpm --filter @nimasu/web dev (:3000)
pnpm migrate            # apply this vertical's own db package migrations (VERTICAL_SCHEMA set)
pnpm db:generate        # drizzle-kit generate for this vertical's schema
pnpm db:seed            # seed this vertical's demo tenant
```

The vertical scripts are plain `pnpm --filter`/`pnpm -r` invocations with the local Postgres env and
`VERTICAL_SCHEMA` baked in — no scoping tool, no sync flags.

## Keeping shared tooling + host in sync

`tooling/*` (including `vertical-config/schema.json`) and the reference `apps/web` host code are
**authored in `platform/`** (and mirrored in `sample-vertical/`), then copied into each vertical repo.
When you change the tooling configs or the cross-cutting host behavior (middleware, shell, settings,
auth routes), update it in `platform`/`sample-vertical` and re-copy into `learnity/` + `quickito/`.
The vertical-specific parts (routes under `dashboard/**`, `lib/active-vertical.ts`, `lib/active-db.ts`,
`transpilePackages`) stay owned by each vertical.

## Adding a new vertical repo

Clone `sample-vertical` as a sibling of `platform`, rename ids/scopes, point `pnpm.overrides` at
`../platform`, fill `<id>.vertical.json`, add your modules + db package, and own your `apps/web`. Full
recipe: [10 — New Vertical (from the sample repo)](./10-adding-a-vertical.md).

```bash
cd NimasuMultiVentures
cp -R sample-vertical <vertical>        # (or clone the sample repo)
cd <vertical>
# rename sample→<id>, @nimasu/sample-*→your scope, set dbSchema + overrides
cd ../platform && pnpm build:shared
cd ../<vertical> && pnpm install && pnpm typecheck && pnpm build && pnpm migrate
```

Verify green and that the `.next` contains only this vertical's code.

See also: [11 — Vertical-Owned apps/web](./11-skeleton-and-verticals.md),
[12 — Build and Packaging](./12-build-and-packaging.md).

