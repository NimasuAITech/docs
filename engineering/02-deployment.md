# Deployment Guide

## Deployment topologies

There are two documented ways to run the platform:

- **Option A — Managed cloud** (this document): Vercel (web + admin) + Fly.io (AI gateway) + Neon (Postgres) + Upstash (Redis) + Cloudflare. Zero-ops hosting, instant rollback, DB HA/PITR, horizontal scale. Best for production at scale and multi-tenant SaaS.
- **Option B — Single standalone server**: one Linux box with Docker Compose (web + admin + Postgres + self-hosted Redis + Caddy), keeping only Cloudflare R2/Images and Stripe external. Cheapest and simplest; single point of failure. See [08-standalone-server-deployment.md](./08-standalone-server-deployment.md).

> **Dependencies are per-vertical.** The infrastructure map below shows every service the *platform* can use, but an individual vertical uses only a subset. **Quickito (manufacturing)** uses Postgres, Better Auth, Cloudflare R2/Images, and (optionally) Stripe + Redis — it does **not** use Mux, 100ms, Resend, or Inngest; those are **learnity (education) only**. See the [required-vs-optional table](./05-infrastructure-overview.md#required-vs-optional-dependencies-per-vertical).

## Environment Matrix

| Environment | Branch | URLs | Database | Purpose |
|---|---|---|---|---|
| Local | any | localhost:3000 (web), localhost:3001 (admin) | Docker or Neon dev branch | Development |
| Preview | feature/* PRs | `pr-{n}.vercel.app` (web + admin) | Neon staging branch | PR review |
| Staging | `main` (pre-deploy) | `staging.platform.com`, `staging-admin.platform.com` | Neon staging branch | QA + integration tests |
| Production | `main` (post-approve) | `*.platform.com` (web), `admin.platform.com` (admin) | Neon main branch | Live |

---

## Infrastructure Map

```mermaid
graph TB
    subgraph DNS["Cloudflare DNS"]
        WildCard["*.platform.com → Vercel (web)"]
        AdminDNS["admin.platform.com → Vercel (admin)"]
        CfSaaS["Cloudflare for SaaS<br/>custom tenant domains"]
    end

    subgraph Vercel["Vercel — two separate projects"]
        subgraph WebProject["Project: nimasu-web"]
            EdgeWeb["Edge Middleware<br/>(tenant resolution)"]
            SSRWeb["Next.js SSR + API Routes<br/>(apps/web)"]
        end
        subgraph AdminProject["Project: nimasu-admin"]
            EdgeAdmin["Edge Middleware<br/>(ADMIN_SECRET check)"]
            SSRAdmin["Next.js SSR + API Routes<br/>(apps/admin)"]
        end
    end

    subgraph FlyIO["Fly.io"]
        LiteLLM["LiteLLM proxy<br/>apps/ai-gateway"]
    end

    subgraph Neon["Neon Postgres (shared DB)"]
        PGMain["main branch<br/>(production)"]
        PGStaging["staging branch"]
    end

    subgraph Upstash["Upstash Redis (shared)"]
        Redis["Redis<br/>(tenant cache, rate limits, branding cache)"]
    end

    subgraph Cloudflare2["Cloudflare"]
        R2["R2 Bucket"]
        CFImg["Cloudflare Images"]
    end

    subgraph External["External Services"]
        Mux["Mux (video) — learnity only"]
        Ably["Ably (real-time) — learnity only"]
        Resend["Resend (email) — learnity only"]
        Inngest["Inngest (jobs) — learnity only"]
        HMS["100ms (live video) — learnity only"]
        Stripe["Stripe (payments)"]
        Sentry["Sentry (errors)"]
        Axiom["Axiom (logs)"]
    end

    DNS --> WebProject
    DNS --> AdminProject
    EdgeWeb <--> Redis
    EdgeAdmin <--> Redis
    SSRWeb <--> PGMain
    SSRAdmin <--> PGMain
    SSRWeb <--> Redis
    SSRAdmin <--> Redis
    SSRWeb <--> R2
    SSRWeb <--> CFImg
    SSRWeb --> LiteLLM
    SSRWeb --> Inngest
    SSRWeb <--> Ably
    SSRWeb <--> HMS
    SSRWeb --> Mux
    SSRWeb --> Resend
    SSRWeb --> Stripe
    SSRWeb --> Sentry
    SSRWeb --> Axiom
    SSRAdmin --> Sentry
```

**Key point:** Both apps share the same Neon database and Upstash Redis. `apps/admin` uses `db` directly (no `withTenant()`) because it intentionally operates across all tenants.

---

## CI/CD Pipeline

```mermaid
flowchart TD
    Push["git push / PR opened"] --> GH["GitHub Actions"]

    GH --> Parallel1["[parallel]"]
    Parallel1 --> Lint["pnpm lint<br/>pnpm typecheck"]
    Parallel1 --> Unit["pnpm test<br/>(Vitest)"]
    Parallel1 --> Build["pnpm build<br/>(web + admin)"]

    Lint --> Gate1{All pass?}
    Unit --> Gate1
    Build --> Gate1

    Gate1 -->|fail| Blocked["❌ PR blocked"]
    Gate1 -->|pass| Preview["Vercel Preview Deploy<br/>(web + admin, per PR)"]

    Preview --> E2E["pnpm test:e2e<br/>(Playwright against preview URLs)"]

    E2E --> Gate2{E2E pass?}
    Gate2 -->|fail| Blocked2["❌ Deploy blocked"]
    Gate2 -->|pass| PRReady["✅ PR ready to merge"]

    PRReady -->|merge to main| Staging["Auto-deploy to Staging<br/>(web + admin, Neon staging branch)"]
    Staging --> SmokeTest["Smoke tests on staging"]
    SmokeTest --> Gate3{Pass?}
    Gate3 -->|fail| Alert["🚨 Alert — staging broken"]
    Gate3 -->|pass| ProdDeploy["Manual approval → Deploy to Production"]
    ProdDeploy --> Migration["pnpm vertical:migrate &lt;id&gt; (per vertical; DATABASE_DIRECT_URL set)"]
    Migration --> LiveCheck["Post-deploy health checks (web + admin /api/health)"]
```

---

## Vercel Setup — Two Projects

### Project 1: `nimasu-web` (apps/web)

```bash
# Link project (from repo root)
vercel link --project nimasu-web

# Key build config
vercel env add DATABASE_URL production
vercel env add BETTER_AUTH_SECRET production
# ... all vars from apps/web/.env.example
```

`vercel.json` for web:
```json
{
  "buildCommand": "pnpm --filter=@nimasu/web build",
  "installCommand": "pnpm install --frozen-lockfile",
  "framework": "nextjs",
  "regions": ["iad1"],
  "env": { "PLATFORM_DOMAIN": "platform.com" }
}
```

Domains: `*.platform.com` (wildcard) + `platform.com` (root)

### Project 2: `nimasu-admin` (apps/admin)

```bash
vercel link --project nimasu-admin

vercel env add DATABASE_URL production          # same Neon connection string as web
vercel env add UPSTASH_REDIS_REST_URL production
vercel env add UPSTASH_REDIS_REST_TOKEN production
vercel env add ADMIN_SECRET production          # strong random string; this IS the admin password
```

`vercel.json` for admin:
```json
{
  "buildCommand": "pnpm --filter=@nimasu/admin build",
  "installCommand": "pnpm install --frozen-lockfile",
  "framework": "nextjs",
  "regions": ["iad1"]
}
```

Domain: `admin.platform.com`

**Security note:** `ADMIN_SECRET` is the sole credential for the entire operator portal. Use a 32+ character random string. Rotate by updating the Vercel env var and redeploying — all existing cookies are immediately invalidated.

---

## Neon Database Setup

Both apps share one Neon project with two branches:

```bash
npm i -g neonctl && neonctl auth

neonctl projects create --name nimasu
neonctl branches create --name staging --project-id <id>

# Pooled URL (apps/web + apps/admin runtime)
neonctl connection-string main --pooled

# Direct URL (migrations only)
neonctl connection-string main
```

**Migration rule**: Migrations must be backwards-compatible. New columns are nullable or have defaults. Column renames are two-step (add new → deploy → backfill → remove old).

---

## Fly.io — AI Gateway

```bash
cd apps/ai-gateway
fly launch --name nimasu-ai-gateway --region iad
fly secrets set OPENAI_API_KEY=sk-... ANTHROPIC_API_KEY=sk-ant-... LITELLM_MASTER_KEY=...
fly deploy
```

`fly.toml` key settings:
```toml
[http_service]
  min_machines_running = 1    # always-on — never scale to zero
```

---

## GitHub Actions Workflow

### `.github/workflows/ci.yml`

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with: { version: 9 }
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm typecheck
      - run: pnpm test
      - run: pnpm build    # builds both apps/web and apps/admin

  e2e:
    needs: check
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with: { version: 9 }
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: npx playwright install --with-deps chromium
      - run: pnpm test:e2e
        env:
          PLAYWRIGHT_BASE_URL: ${{ vars.STAGING_URL }}
          PLAYWRIGHT_ADMIN_URL: ${{ vars.STAGING_ADMIN_URL }}
          ADMIN_SECRET: ${{ secrets.ADMIN_SECRET }}
          TEST_TENANT_SLUG: ${{ vars.TEST_TENANT_SLUG }}
```

---

## Secrets Management

```mermaid
graph TD
    subgraph "Secret Sources"
        GH["GitHub Secrets (CI/CD)"]
        VercelWeb["Vercel Env — nimasu-web"]
        VercelAdmin["Vercel Env — nimasu-admin"]
        Fly["Fly.io Secrets (ai-gateway)"]
        Local[".env.local (never committed)"]
    end

    subgraph "Environments"
        Prod["Production"]
        Staging["Staging"]
        Preview["Preview"]
        Dev["Local Dev"]
    end

    VercelWeb --> Prod
    VercelAdmin --> Prod
    VercelWeb --> Staging
    VercelAdmin --> Staging
    Local --> Dev
    GH --> Staging
    Fly --> Prod
```

**Rules:**
- No secrets in source code or `vercel.json`
- `NEXT_PUBLIC_*` vars are exposed to the browser — only non-sensitive publishable keys (Stripe, Ably)
- `ADMIN_SECRET` must only exist in Vercel env for the admin project — never in the web project
- Rotate `ADMIN_SECRET` via `vercel env rm ADMIN_SECRET production && vercel env add ADMIN_SECRET production` — all admin sessions invalidate immediately

---

## Post-Deploy Checklist

After every production deployment:

- [ ] Web health: `GET https://platform.com/api/health` → 200
- [ ] Admin health: `GET https://admin.platform.com/api/health` → 200
- [ ] Tenant routing: `https://demo.platform.com` loads dashboard
- [ ] Admin login: `https://admin.platform.com/login` accepts `ADMIN_SECRET`
- [ ] Education SPA: `https://admin.platform.com/learnity-marketing` loads without login
- [ ] DB: Neon connection pool healthy
- [ ] Redis: cache hit rate normal (Upstash dashboard)
- [ ] Inngest: functions registered
- [ ] Sentry: no new error spikes

