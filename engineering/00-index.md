# Engineering Operations Index

## Contents

| File | Contents |
|---|---|
| [01-local-development.md](./01-local-development.md) | Prerequisites, env vars (web + admin), first-time setup, database workflow, Inngest + Stripe local setup |
| [02-deployment.md](./02-deployment.md) | CI/CD pipeline design, two-Vercel-project architecture, Neon branches, Fly.io, Cloudflare, secrets management |
| [08-standalone-server-deployment.md](./08-standalone-server-deployment.md) | Single-server deploy (Docker Compose): Caddy + web + admin + Postgres + self-hosted Redis, wildcard TLS, hardening, backups |
| [03-testing-strategy.md](./03-testing-strategy.md) | Test pyramid, unit tests (Vitest), integration tests (real DB), mocking strategy |
| [04-e2e-testing.md](./04-e2e-testing.md) | Playwright setup, multi-tenant fixtures, Page Objects, 30 critical journeys, CI integration |
| [05-infrastructure-overview.md](./05-infrastructure-overview.md) | Full infra diagram, environment matrix, service failure modes, scaling runbook, disaster recovery |
| [06-vscode-setup.md](./06-vscode-setup.md) | VS Code import, recommended extensions, workspace settings, launch configs, tasks |
| [07-development-process.md](./07-development-process.md) | Git branching per repo, feature development workflow, adding modules, API routes, code review checklist |

---

## Quick Reference

### Start Local Dev

```bash
# Clone platform + a vertical as SIBLINGS under one parent dir:
#   NimasuMultiVentures/{platform, learnity, quickito, ...}

# 1) Platform: install + build the shared @nimasu/* packages, bring up Postgres
cd platform
pnpm install
pnpm build:shared          # tsup dist/ for every @nimasu/* package
pnpm db:up                 # docker compose Postgres (nimasu:nimasu@localhost:5432/nimasu)
pnpm dev:admin             # apps/admin → localhost:3001 (all tenants; separate terminal)

# 2) Vertical (owns its own apps/web): install, migrate, seed, run
cd ../learnity             # or ../quickito
pnpm install               # links platform via file:../platform overrides
pnpm migrate && pnpm db:seed
pnpm dev                   # this vertical's apps/web → localhost:3000
```

> Each vertical repo **owns** a complete `apps/web`; there is no shared skeleton and no sync
> step. Switching verticals is just `cd ../quickito && pnpm dev`. See
> [01-local-development.md](./01-local-development.md) and
> [../architecture/platform/11-skeleton-and-verticals.md](../architecture/platform/11-skeleton-and-verticals.md).

### Run Tests

```bash
# In platform (shared packages) or a vertical repo:
pnpm test                    # unit tests (Vitest)
pnpm typecheck               # type-check the workspace
# E2E lives in the vertical that owns apps/web:
pnpm --filter @nimasu/web test:e2e
```

### Deploy

```bash
# Two documented topologies:
#  A) Managed cloud  — Vercel + Fly + Neon + Upstash   → 02-deployment.md
#  B) Single server  — Docker Compose on one box       → 08-standalone-server-deployment.md

# Each repo deploys independently.
# Platform (admin/mobile) and each vertical's apps/web are separate deployments.

# A vertical's app + migrations:
cd learnity
pnpm build                       # build:shared prerequisite runs in ../platform
pnpm migrate                     # apply this vertical's pending migrations (set DATABASE_DIRECT_URL)

# Platform operator portal:
cd ../platform && pnpm --filter @nimasu/admin build
fly deploy                       # redeploy AI gateway
```

### Rollback

```bash
# Instant rollback via Vercel dashboard:
# vercel.com → project → Deployments → ⋮ → Promote to Production

# Via CLI:
vercel alias set <old-deploy-url>.vercel.app platform.com
```

### Health Checks

```bash
curl https://platform.com/api/health
curl https://admin.platform.com/api/health
```

### Key Dashboards

| Service | Dashboard |
|---|---|
| Web app deployments | vercel.com → nimasu-web |
| Admin app deployments | vercel.com → nimasu-admin |
| Database | console.neon.tech |
| Redis | console.upstash.com |
| Background jobs | app.inngest.com |
| AI gateway logs | `fly logs -a nimasu-ai-gateway` |
| Error tracking | sentry.io |
| Request logs | axiom.co |
| Payments | dashboard.stripe.com |

