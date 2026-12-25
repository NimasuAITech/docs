# Infrastructure Overview

## Environment Matrix

| | Local | Preview | Staging | Production |
|---|---|---|---|---|
| **Trigger** | `pnpm dev` | PR opened | Merge to `main` | Manual promote |
| **App** | localhost:3000 | Vercel preview URL | staging.platform.com | platform.com |
| **Database** | Docker Postgres or Neon dev branch | Neon staging branch | Neon staging branch | Neon main branch |
| **Redis** | Upstash local emulator or cloud dev | Upstash staging | Upstash staging | Upstash production |
| **Migrations** | Manual, per vertical (`pnpm vertical:migrate <id>`) | Auto on deploy | Auto on deploy | Manual approval in CI |
| **AI Gateway** | Fly.io dev deployment | Fly.io dev deployment | Fly.io staging | Fly.io production |
| **Stripe** | Test mode keys | Test mode keys | Test mode keys | Live keys |
| **Email** | Resend test mode (no delivery) | Resend test mode | Resend test mode | Resend production |
| **100ms** | Dev app | Dev app | Dev app | Production app |
| **Ably** | Dev app | Dev app | Dev app | Production app |

---

## Required vs optional dependencies per vertical

The environment schema (`platform/packages/config/src/index.ts`) is **shared across all verticals**, so
it marks many services as required even when a given vertical never calls them. What a deployment
*actually* needs depends on the vertical it serves.

| Dependency | Platform role | Learnity (education) | Quickito (manufacturing) |
|---|---|---|---|
| **Postgres** | Source of truth | ✅ required | ✅ required |
| **Better Auth** (sessions in PG) | Auth | ✅ required | ✅ required |
| **Cloudflare R2 + Images** | File / image uploads | ✅ required | ✅ required |
| **Redis** (Upstash REST) | Tenant cache + rate limits | ◐ optional (`DISABLE_REDIS`) | ◐ optional (`DISABLE_REDIS`) |
| **Stripe** | Payments | ◐ if billing on | ◐ if billing module on |
| **LiteLLM / AI gateway** | AI features | ✅ used | ◐ AI panels degrade if absent |
| **Ably** | Real-time | ✅ used | ◐ realtime degrades if absent |
| **Mux** | Video (HLS) | ✅ used | ❌ unused |
| **100ms (HMS)** | Live classes | ✅ used | ❌ unused |
| **Resend** | Transactional email | ✅ used | ❌ unused |
| **Inngest** | Background jobs | ✅ used | ❌ unused |

For a **manufacturing-only** box, the ❌ rows are schema-required but never called — give them
placeholder values that satisfy the Zod shape, or change them to `.optional()` in the config package.
Do not use `SKIP_ENV_VALIDATION=true` in production (it disables all validation). See the
[standalone server guide](./08-standalone-server-deployment.md#8-environment-envproduction).

---

## Full Infrastructure Diagram

```mermaid
graph TB
    subgraph Users
        Browser["End User Browser"]
        Admin["Platform Admin"]
        DevOps["Developer / CI"]
    end

    subgraph "Cloudflare (Edge / DNS)"
        CF_DNS["DNS<br/>*.platform.com<br/>platform.com"]
        CF_SaaS["Cloudflare for SaaS<br/>custom tenant domains<br/>TLS termination"]
        CF_R2["R2 Object Storage<br/>documents, attachments<br/>certificates, exports"]
        CF_Img["Cloudflare Images<br/>avatars, course covers<br/>CDN + transforms"]
    end

    subgraph "Vercel (App Hosting)"
        V_Edge["Edge Runtime<br/>middleware.ts<br/>tenant resolution"]
        V_Server["Serverless Functions<br/>Next.js API routes<br/>Server Components"]
        V_Static["CDN<br/>static assets<br/>JS bundles"]
    end

    subgraph "Fly.io (AI Gateway)"
        Fly["LiteLLM Proxy<br/>apps/ai-gateway<br/>1 shared-cpu-1x instance"]
    end

    subgraph "Neon (Postgres)"
        N_Main["main branch<br/>production data<br/>(all vertical schemas: learnity, quickito, …)"]
        N_Staging["staging branch"]
        N_Dev["dev/{name} branches"]
    end

    subgraph "Upstash"
        U_Prod["Redis (production)<br/>tenant cache, rate limits<br/>idempotency keys"]
        U_Staging["Redis (staging)"]
    end

    subgraph "External SaaS"
        Inngest["Inngest<br/>background jobs<br/>durable functions"]
        Resend["Resend<br/>transactional email"]
        Ably["Ably<br/>WebSocket / real-time<br/>messaging + notifications"]
        HMS["100ms.live<br/>live video WebRTC<br/>recording"]
        Mux["Mux<br/>video HLS<br/>per-minute billing"]
        Stripe["Stripe<br/>subscriptions + payments<br/>Stripe Connect"]
        Sentry["Sentry<br/>error tracking"]
        Axiom["Axiom<br/>structured logs"]
    end

    subgraph "LLM Providers"
        OpenAI["OpenAI"]
        Anthropic["Anthropic"]
        Gemini["Google Gemini"]
    end

    Browser --> CF_DNS
    Browser --> CF_SaaS
    CF_DNS --> V_Edge
    CF_SaaS --> V_Edge
    V_Edge --> U_Prod
    V_Edge --> V_Server
    V_Server --> N_Main
    V_Server --> U_Prod
    V_Server --> CF_R2
    V_Server --> CF_Img
    V_Server --> Fly
    V_Server --> Inngest
    V_Server --> Ably
    V_Server --> HMS
    V_Server --> Mux
    V_Server --> Stripe
    V_Server --> Sentry
    V_Server --> Axiom
    Inngest --> N_Main
    Inngest --> Resend
    Inngest --> Ably
    Fly --> OpenAI
    Fly --> Anthropic
    Fly --> Gemini
    DevOps --> N_Dev
    DevOps --> N_Staging
```

---

## Service Responsibilities

| Service | Role | Failure Mode | Fallback |
|---|---|---|---|
| **Neon Postgres** | Source of truth for all data | Hard failure — app down | Neon has built-in HA; use connection pooler for resilience |
| **Upstash Redis** | Tenant resolution cache, rate limits | Degraded — middleware falls back to DB | `resolveTenant()` falls back to direct DB query on cache miss |
| **Vercel** | App hosting + edge routing | Full outage if Vercel is down | No fallback — single hosting provider |
| **Inngest** | Background jobs | Jobs queue up; no data loss | Events are durable; replayed when Inngest recovers |
| **Ably** | Real-time message delivery | Messages not delivered in real-time | DB is source of truth; refresh on next page load shows all messages |
| **100ms** | Live video sessions | Session cannot start | Show error with rescheduling option |
| **Resend** | Email delivery | Emails not sent | Inngest retries; show in-app notification as fallback |
| **LiteLLM/Fly** | AI features | AI buttons disabled | Catch `enforceCapLimit()` error, disable AI UI elements gracefully |
| **Cloudflare R2** | File storage | Uploads fail, downloads fail | Show upload error; signed URL generation fails gracefully |
| **Stripe** | Payment processing | Checkout session fails | Show payment error; retain subscription state from last webhook |

---

## Scaling Runbook

### When Neon is slow (query latency > 500ms p99)

```mermaid
flowchart TD
    Alert["Neon latency alert"] --> Check1["Check Neon dashboard:<br/>active connections, query stats"]
    Check1 --> PoolCheck{"Connection pool<br/>exhausted?"}
    PoolCheck -->|Yes| Pool["Switch to pooled connection string<br/>or increase pool size in Drizzle config"]
    PoolCheck -->|No| QueryCheck{"Slow query<br/>identified?"}
    QueryCheck -->|Yes| Index["Add missing index<br/>Run EXPLAIN ANALYZE"]
    QueryCheck -->|No| Scale["Upgrade Neon compute tier<br/>(scale up, not out — single Postgres)"]
```

### When Vercel function timeout > 10s

- Move the slow operation to an Inngest job (async)
- Return 202 Accepted immediately, notify user on completion
- Vercel Serverless timeout limit: 60s (Pro plan); 10s (Hobby)

### When Upstash rate limits hit

- Check for hot-key access patterns (single tenant hammering one Redis key)
- Add jitter to cache TTL to spread expiry
- Upgrade to Upstash Pro for higher throughput limits

### When Inngest job volume exceeds free tier

- Free tier: 50,000 function runs/month
- Batch Stripe usage reports (report daily, not per-event)
- Consolidate nightly cron jobs into one orchestrator function
- Upgrade to Inngest Pro when approaching limit

### When Ably message volume exceeds free tier

- Free tier: 6M messages/month
- Audit channel subscriptions — unsubscribe when component unmounts
- Switch low-frequency channels to DB polling (e.g., unread count can poll every 30s)
- Upgrade to Ably PAYG when needed

---

## Secrets & Environment Management

```mermaid
graph TD
    subgraph "Secret Storage"
        VercelEnv["Vercel Environment Variables<br/>(per environment scope)"]
        FlySecrets["Fly.io Secrets<br/>(ai-gateway only)"]
        GHSecrets["GitHub Actions Secrets<br/>(CI/CD use only)"]
        LocalEnv[".env.local<br/>(never committed)"]
    end

    subgraph "Access Pattern"
        App["Next.js Runtime"] --> VercelEnv
        AIGateway["LiteLLM Runtime"] --> FlySecrets
        CIJobs["CI Jobs"] --> GHSecrets
        DevLocally["Local Dev"] --> LocalEnv
    end

    subgraph "Rotation Procedure"
        NewSecret["Generate new secret"] --> UpdateVercel["vercel env add KEY production"]
        UpdateVercel --> UpdateGH["Update GitHub secret"]
        UpdateGH --> Redeploy["Redeploy to pick up new value<br/>(or wait for next deploy)"]
        Redeploy --> RevokeOld["Revoke old secret at provider"]
    end
```

**Rotation schedule:**
- `BETTER_AUTH_SECRET` — rotate every 90 days (all active sessions invalidated)
- Stripe keys — rotate only if leaked; test keys monthly review
- Provider API keys (Ably, Mux, 100ms) — rotate annually or on suspected leak
- `LITELLM_MASTER_KEY` — rotate every 90 days

---

## Monitoring & Alerting

```mermaid
graph LR
    subgraph "Data Sources"
        Vercel_Analytics["Vercel Analytics<br/>p50/p75/p99 TTFB<br/>per route"]
        Sentry_Errors["Sentry<br/>exception rate<br/>per release"]
        Axiom_Logs["Axiom<br/>structured request logs<br/>custom metrics"]
        Neon_Metrics["Neon dashboard<br/>connection count<br/>query latency"]
        Inngest_Dashboard["Inngest dashboard<br/>function run rate<br/>failure rate"]
    end

    subgraph "Alerts (email / Slack)"
        Sentry_Alert["Sentry: new error type<br/>or spike > 10x baseline"]
        Axiom_Alert["Axiom: p99 latency > 2s<br/>for 5 consecutive minutes"]
        Neon_Alert["Neon: connection pool > 80%<br/>or latency > 500ms"]
        Inngest_Alert["Inngest: function failure rate > 5%"]
    end

    Sentry_Errors --> Sentry_Alert
    Axiom_Logs --> Axiom_Alert
    Neon_Metrics --> Neon_Alert
    Inngest_Dashboard --> Inngest_Alert
```

### Key Metrics to Watch

| Metric | Healthy | Warning | Critical |
|---|---|---|---|
| Next.js p99 response time | < 500ms | 500ms–2s | > 2s |
| Neon connection pool usage | < 50% | 50–80% | > 80% |
| Inngest function failure rate | < 1% | 1–5% | > 5% |
| Sentry new error rate | 0/hr baseline | 5×/hr baseline | 10×/hr baseline |
| Redis cache hit rate | > 90% | 70–90% | < 70% |

---

## Disaster Recovery

| Scenario | RTO | RPO | Action |
|---|---|---|---|
| Vercel deployment broken | 5 min | 0 | Instant rollback via Vercel dashboard → previous deployment |
| Bad migration deployed | 15 min | ~0 | Neon point-in-time restore; rollback migration file; redeploy |
| Neon primary unavailable | 5 min | < 1 min | Neon handles HA automatically; update connection string if failover IP changes |
| LiteLLM (Fly.io) down | 2 min | N/A | `fly deploy` or `fly machines restart`; AI features degrade gracefully |
| Secret accidentally exposed | 1 hr | N/A | Rotate secret immediately (see rotation procedure above); audit access logs |

**Neon Point-in-Time Restore:**
```bash
# Restore to a point in time (last known good state)
neonctl branches restore main \
  --source-branch main \
  --timestamp "2024-01-15T10:30:00Z" \
  --project-id <your-project-id>
```

---

## Docker Compose (Local Development)

```yaml
# docker-compose.yml (root of repo)
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: nimasu
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    command: redis-server --requirepass local-dev-token
    ports:
      - "6379:6379"

  # Optional: Upstash Redis emulator (REST API compatible)
  upstash-redis:
    image: hiett/serverless-redis-http:latest
    environment:
      SRH_MODE: env
      SRH_TOKEN: local-dev-token
      SRH_CONNECTION_STRING: "redis://:local-dev-token@redis:6379"
    ports:
      - "8079:80"
    depends_on: [redis]

volumes:
  postgres_data:
```

```bash
# Start local services
docker compose up -d

# Stop (data preserved)
docker compose stop

# Reset (data deleted)
docker compose down -v
```

Use Upstash REST emulator (`localhost:8079`) so the same `@upstash/redis` SDK works locally and in production without code changes.

---

## Self-hosting Redis (standalone server)

`apps/web/middleware.ts` and `lib/api-handler.ts` import `@upstash/redis/cloudflare` — an **HTTP/REST**
client, not a TCP one. This has two consequences when you leave managed Upstash:

1. **Keep Redis, self-hosted.** Put `hiett/serverless-redis-http` (the same REST shim used for local
   dev above) in front of a `redis:7` container and point `UPSTASH_REDIS_REST_URL` at it. The SDK is
   unchanged, so tenant-cache and per-tenant rate-limiting keep working. A plain `redis://` TCP URL
   will **not** work with this client.
2. **Drop Redis entirely.** Set `DISABLE_REDIS=true`. The middleware falls back to a null client
   (tenant resolution goes straight to Postgres on every request) and `api-handler.ts` skips
   rate-limiting. Acceptable for a single-tenant or low-traffic box; lose it before you need
   abuse protection.

Full compose wiring is in the [standalone server guide](./08-standalone-server-deployment.md#7-docker-composeyml).

