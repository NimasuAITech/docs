# Local Development Guide

## Prerequisites

| Tool | Version | Install |
|---|---|---|
| Node.js | 20 LTS | `nvm install 20` |
| pnpm | 9+ | `npm i -g pnpm` |
| Docker Desktop | latest | docker.com |
| Git | any | system |

---

## Multi-repo layout

The platform and each vertical are **separate git repos, checked out as siblings** under one parent
dir so a vertical's `file:../platform/...` links resolve:

```
NimasuMultiVentures/
  platform/     → shared @nimasu/* packages + platform modules + apps/admin + tooling (the library)
  learnity/     → Learnity (Education) vertical — owns its own apps/web + apps/mobile + packages/api-client
  quickito/     → Quickito (Manufacturing) vertical — owns its own apps/web
  docs/         → this documentation
```

You develop **inside a vertical repo** for tenant-facing work (it owns `apps/web`), and inside
`platform/` for shared packages, platform modules, and the operator portal.

---

## Quick Start

```bash
# 0. Clone platform + a vertical as SIBLINGS under one parent dir
mkdir NimasuMultiVentures && cd NimasuMultiVentures
git clone <platform-url> platform
git clone <learnity-url>  learnity

# 1. Platform: install + build the shared packages, start Postgres
cd platform
pnpm install
pnpm build:shared         # tsup dist/ for every @nimasu/* (re-run after changing a platform package)
pnpm db:up                # docker compose Postgres 16 (or use your own local Postgres)

# 2. Vertical: install (links platform via file: overrides), migrate + seed, run
cd ../learnity
pnpm install              # resolves @nimasu/* → file:../platform via pnpm.overrides
pnpm migrate              # apply this vertical's own migrations against its schema
pnpm db:seed              # seed this vertical's demo tenant
pnpm dev                  # this vertical's apps/web → http://localhost:3000

# 3. Operator portal (in the platform repo)
cd ../platform
pnpm dev:admin            # apps/admin → http://localhost:3001 (all tenants, all verticals)
```

> **Each vertical owns its own `apps/web`.** There is no shared skeleton and no sync step —
> `pnpm dev` in a vertical repo runs that vertical's real, committed app directly. **One process
> serves one vertical.** See
> [Vertical-Owned apps/web](../architecture/platform/11-skeleton-and-verticals.md).

---

## Working with Verticals

A vertical (`learnity`, `quickito`, …) is its own repo with its own Postgres schema, migration
folder, module packages, and `apps/web`. Its `package.json` scripts act on that one vertical — there
is no scoping tool:

```bash
# in the vertical repo
pnpm build:shared   # convenience — runs `pnpm -C ../platform build:shared` (learnity chains `pnpm --filter @nimasu/api-client build`)
pnpm typecheck      # pnpm -r typecheck
pnpm build          # next build of this vertical's apps/web
pnpm dev            # next dev on :3000
pnpm dev:mobile     # (learnity only) Expo Metro on :8081 — iOS/Android edu client
pnpm migrate        # apply this vertical's migrations (VERTICAL_SCHEMA + local Postgres env baked in)
pnpm db:generate    # drizzle-kit generate for this vertical's schema
pnpm db:seed        # seed this vertical's demo tenant
pnpm db:studio      # drizzle-kit studio for this vertical (https://local.drizzle.studio)
```

These scripts bake in `VERTICAL_SCHEMA=<dbSchema>` (from `<id>.vertical.json`) and the local Docker
DB URL, so no shell exports are needed for the common flows.

**Switching verticals locally** = switch repos. No re-sync, no `.next` clearing:

```bash
cd ../quickito && pnpm dev    # runs quickito's own apps/web on :3000
```

Whenever you change a **platform** package, re-run `pnpm build:shared` in `platform/`, then
`pnpm install` in the vertical to relink the refreshed `dist/`.

---

## Postgres (Docker)

`platform/docker-compose.yml` runs Postgres 16 (`pnpm db:up` in the platform repo):

```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: nimasu
      POSTGRES_PASSWORD: nimasu
      POSTGRES_DB: nimasu
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
```

```bash
pnpm db:up                  # (in platform/) start in background
docker compose down         # stop
docker compose down -v      # stop + wipe data
```

All repos share this one local Postgres at `postgresql://nimasu:nimasu@localhost:5432/nimasu`; each
vertical uses its own named schema within it.

---

## Environment Variables

Each repo carries its own `.env.local` files pre-populated with stub values for external services
(R2, Redis, Mux, Stripe, etc.). `SKIP_ENV_VALIDATION=true` bypasses t3-env strict validation so apps
boot without real credentials.

### The vertical's `apps/web/.env.local` (key vars)

| Variable | Value | Purpose |
|---|---|---|
| `DATABASE_URL` | `postgresql://nimasu:nimasu@localhost:5432/nimasu` | App DB connection |
| `BETTER_AUTH_SECRET` | `stub-secret-...` | Session signing |
| `BETTER_AUTH_URL` | `http://localhost:3000` | Auth base URL |
| `PLATFORM_DOMAIN` | `localhost:3000` | Tenant URL generation |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | Client-side base URL |

### The platform's `apps/admin/.env.local` (key vars)

| Variable | Value | Purpose |
|---|---|---|
| `DATABASE_URL` | `postgresql://nimasu:nimasu@localhost:5432/nimasu` | Cross-tenant DB |
| `ADMIN_SECRET` | `smoke-test-admin-secret-48-chars-long-ok-yes` | Admin portal password |
| `PLATFORM_DOMAIN` | `localhost:3000` | Tenant live URL generation |

---

## Demo Tenant & Test Accounts

Running `pnpm db:seed` (in the vertical repo) creates a fully-configured demo tenant with all
modules active.

### Access URL

```
http://<slug>.localhost:3000
```

(Your browser must resolve `*.localhost` subdomains — all modern browsers do this automatically.)

The demo tenant seed creates a `quickito-demo` (Quickito) or `learnity-demo` (Learnity) tenant. Its landing page at `http://quickito-demo.localhost:3000/` is served when the `landing-page` module is installed and `published=true`. Bare `http://localhost:3000` serves the SaaS marketing page.

### Demo Credentials

| Role | Email | Password | Access Level |
|---|---|---|---|
| Institution Admin | `admin@demo.school` | `Demo@1234` | Full platform management |
| Teacher | `teacher@demo.school` | `Demo@1234` | Course creation, grading |
| Student | `student@demo.school` | `Demo@1234` | Course enrollment, learning |
| Guardian | `guardian@demo.school` | `Demo@1234` | Student progress visibility |

### Active Modules on Demo Tenant

All education and platform modules are pre-installed:
`branding`, `landing-page`, `file-service`, `notifications`, `ai-gateway`,
`edu-people`, `edu-courses`, `edu-assignments`, `edu-assessments`,
`edu-live`, `edu-messaging`, `edu-reports`

### Sample Data

- **Course**: "Introduction to Mathematics" (published, 2 units, 3 lessons — text + quiz)
- **Teacher profile**: Taylor Teacher (subjects: Math, Science)
- **Student profile**: Sam Student (Grade 10, enrollment no: STU-2025-001)

### Re-seeding

The seed script is fully idempotent — safe to run multiple times:

```bash
pnpm db:seed
```

---

## Admin Portal

Run it from the **platform** repo:

```bash
cd platform && pnpm dev:admin     # http://localhost:3001
```

Login with the `ADMIN_SECRET` from `platform/apps/admin/.env.local`:

```
smoke-test-admin-secret-48-chars-long-ok-yes
```

From the admin portal you can:
- Create/activate/suspend/delete tenants
- View per-tenant analytics (page views, feature clicks, active users)
- Install/uninstall modules per tenant
- Override feature flags per tenant
- Edit branding (colors, logo)
- Monitor platform health

---

## Subdomain Routing

The vertical's `apps/web/middleware.ts` resolves the tenant from the subdomain. `PLATFORM_DOMAIN` is inlined at build time (via `next.config.mjs` `env:`) so subdomain detection works identically in dev and production without code changes.

```
http://quickito-demo.localhost:3000   → tenant slug: quickito-demo
http://myschool.localhost:3000        → tenant slug: myschool
http://localhost:3000                 → no tenant → SaaS marketing page
```

No `/etc/hosts` changes needed. Modern browsers natively resolve `*.localhost`.

**For production** set `PLATFORM_DOMAIN=yourdomain.com` in the deployment environment. `acme.yourdomain.com` → slug `acme`, bare `yourdomain.com` → SaaS marketing page.

**`?tenant=` shortcut** — when running on bare `localhost` without a subdomain, append `?tenant=<slug>` to test tenant context without DNS:
```
http://localhost:3000?tenant=quickito-demo
```

---

## Database Commands

The vertical's `db:*`/`migrate` scripts set `VERTICAL_SCHEMA=<dbSchema>` (from `<id>.vertical.json`)
and the local Docker DB URL inline, so no shell export is needed for the common flows. Run them from
the vertical repo:

```bash
pnpm db:generate   # drizzle-kit generate for this vertical's schema (writes src/db/drizzle)
pnpm migrate       # apply this vertical's pending migrations
pnpm db:seed       # seed this vertical's demo tenant
```

The db package (`@nimasu/edu-db` / `@nimasu/qk-db`) also exposes `reset` / `studio` targets via
`pnpm --filter @nimasu/<db> <script>` for the destructive drop-and-recreate and the visual browser.

### RLS is journal-tracked and applied automatically

`drizzle-kit generate` only emits `CREATE TABLE`/`CREATE TYPE` — it does **not** generate the
Row-Level Security policies. Those live in a hand-written SQL file that **is** registered in the
Drizzle journal, so `pnpm migrate` applies it like any other migration. No out-of-band step required.

- `src/db/drizzle/0000_*.sql` — creates the vertical's schema (prepended
  `CREATE SCHEMA IF NOT EXISTS "<schema>";`) and all tables/types.
- `src/db/drizzle/000N_enable_rls*.sql` — enables RLS and creates the `tenant_isolation` policy on
  every tenant-scoped table.

Each RLS statement is, per table: `ALTER TABLE x ENABLE ROW LEVEL SECURITY;` +
`CREATE POLICY tenant_isolation ON x USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid);`

Because RLS is journal-tracked, the ordered sequence for a schema change that adds tables is:

```
pnpm db:generate
  → (add ENABLE RLS + policy statements as a new migration in src/db/drizzle, register it in meta/_journal.json)
  → pnpm migrate
  → (re-seed with pnpm db:seed)
```

> **CREATE SCHEMA caveat**: drizzle-kit does not emit `CREATE SCHEMA`, so a freshly-generated `0000`
> migration for a new vertical must have `CREATE SCHEMA IF NOT EXISTS "<dbSchema>";--> statement-breakpoint`
> prepended by hand. See
> [New Vertical](../architecture/platform/10-adding-a-vertical.md).

### Gotcha: "type … already exists" on migrate

If the schema was built by `drizzle-kit push` / a reset rather than the migrator, the
`<schema>.__drizzle_migrations` tracking table is empty. The migrator then tries to replay `0000`
from scratch and dies with e.g. `type "membership_role" already exists`. Fix by backfilling the
already-applied migrations' hashes (SHA-256 of each `.sql`, with the journal's `when` timestamp) into
`__drizzle_migrations`, then re-run `pnpm migrate` so only the new migration applies. Compute hashes
with:

```bash
cd src/db/drizzle && node -e '
const fs=require("fs"),c=require("crypto");
const j=JSON.parse(fs.readFileSync("meta/_journal.json","utf8"));
for(const e of j.entries){const h=c.createHash("sha256")
  .update(fs.readFileSync(e.tag+".sql","utf8")).digest("hex");
  console.log(e.idx, e.tag, e.when, h);}'
```

---

## Drizzle Studio (visual DB browser / SQL editor)

Drizzle Studio is a browser-based GUI for the Docker Postgres. Browse, filter, insert, edit, and
delete rows across **all tenants** — it connects directly (no `withTenant()` RLS), so treat it like
the admin portal: operator-only, full cross-tenant access. It also has a freeform SQL query view.

The db package's `drizzle.config.ts` reads the DB URL straight from `process.env`
(`DATABASE_DIRECT_URL`, falling back to `DATABASE_URL`) rather than from `@nimasu/config`. This is
deliberate: `@nimasu/config`'s t3-env schema validates *every* platform var (Mux, Stripe, Ably, …)
and would refuse to load for a DB-only tool like Studio or migrations.

Because the URL comes from the environment, the vars must be present in the shell. The vertical
root exposes a convenience script that threads them in for you:

```bash
# from the vertical repo root (learnity or quickito)
pnpm db:studio
# → https://local.drizzle.studio
```

Alternatively, launch drizzle-kit directly from the vertical's db package:

```bash
cd src/db
DATABASE_DIRECT_URL="postgresql://nimasu:nimasu@localhost:5432/nimasu" \
  VERTICAL_SCHEMA=learnity \
  pnpm exec drizzle-kit studio
```

### Gotcha: "not enough information to infer relation X.Y"

Studio (and any `db.query.*.findMany({ with: {...} })` call) throws this when a Drizzle `relations()`
block declares `many(Target)` but `Target`'s own `relations()` block is missing the matching inverse
`one(Source, { fields, references })`. Drizzle needs the `one()` side — with `fields`/`references`
naming the FK — to know which foreign key joins the two tables. **Every `many()` must have a matching
`one()` back-reference.** See the schema doc's relations section for the rule.

---

## Mobile (Expo)

The mobile app lives inside **learnity** (education-only). Run from the learnity repo:

```bash
cd learnity && pnpm dev:mobile    # starts Metro bundler on localhost:8081
```

Requires the Expo Go app on device, or an iOS/Android simulator.

---

## Troubleshooting

| Issue | Fix |
|---|---|
| `ECONNREFUSED 5432` | Run `pnpm db:up` in the platform repo |
| `Cannot find module @nimasu/*` in a vertical | Run `pnpm build:shared` in `../platform`, then `pnpm install` in the vertical |
| `drizzle-orm` type clash on `tx.query.*` | Check `.npmrc` has `dedupe-peer-dependents=true` + React pinned in `pnpm.overrides`; reinstall |
| Sign-in returns "Invalid email or password" | Run `pnpm db:seed` (fixes issuer field on accounts) |
| Tenant not found on subdomain | Check `PLATFORM_DOMAIN=localhost:3000` in the vertical's `apps/web/.env.local`; then restart dev server (PLATFORM_DOMAIN is inlined at build time) |
| Subdomain not resolving in production | Set `PLATFORM_DOMAIN=yourdomain.com` in deployment env vars and redeploy |
| Modules not showing in sidebar | Install modules via Admin Portal → Tenant → Modules tab |
| Redis errors in logs | Normal in dev — stubs throw, app falls back to DB gracefully |
| `SKIP_ENV_VALIDATION` missing | Add to `.env.local` to bypass t3-env strict validation |
| Drizzle Studio: "not enough information to infer relation" | A `many()` relation is missing its inverse `one()` back-reference — see Drizzle Studio section |
| `drizzle-kit studio` can't find DB URL | Vars aren't read from `.env.local`; export `DATABASE_DIRECT_URL` in the shell or launch inline (see Drizzle Studio section) |

