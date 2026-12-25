# Standalone Server Deployment

> **Deployment option B — single server.** This guide hosts a vertical's `apps/web`
> (plus the operator `apps/admin`) on **one Linux box** with Docker Compose, a
> self-managed Postgres, and Caddy for reverse-proxy + automatic TLS. For the
> managed-cloud path (Vercel + Fly + Neon + Upstash) see
> [02-deployment.md](./02-deployment.md). For the dependency matrix behind the
> choices here, see [05-infrastructure-overview.md](./05-infrastructure-overview.md).
>
> Examples use **Quickito (manufacturing)**; swap the repo/schema for another vertical.

---

## 1. Topology

One VM runs every process. Only ports **80/443** (Caddy) and **22** (SSH) are exposed;
everything else talks over the internal Docker network.

```mermaid
graph TB
    subgraph Internet
        U["Users<br/>*.erp.example.com"]
        A["Operator<br/>admin.erp.example.com"]
        CF["Cloudflare DNS<br/>(wildcard A record)"]
    end

    subgraph Box["Single Linux server (Docker Compose)"]
        Caddy["Caddy<br/>:80 / :443<br/>auto-TLS + wildcard cert<br/>security headers"]
        Web["web (Next.js)<br/>apps/web :3000<br/>tenant-facing"]
        Admin["admin (Next.js)<br/>apps/admin :3001<br/>operator portal"]
        PG["Postgres 16<br/>(internal only)"]
        Redis["Redis 7<br/>(internal only)"]
        RedisREST["serverless-redis-http<br/>Upstash-REST shim :80"]
    end

    subgraph ExternalSaaS["Retained external SaaS"]
        R2["Cloudflare R2 + Images<br/>file/image uploads"]
        Stripe["Stripe<br/>payments (if billing on)"]
    end

    U --> CF --> Caddy
    A --> CF
    Caddy -->|*.erp / erp| Web
    Caddy -->|admin.erp| Admin
    Web --> PG
    Admin --> PG
    Web --> RedisREST --> Redis
    Web --> R2
    Web --> Stripe
```

**Why a REST shim for Redis?** `apps/web/middleware.ts` and `lib/api-handler.ts` import
`@upstash/redis/cloudflare` — an HTTP/REST client, not a TCP one. To self-host Redis you put
`serverless-redis-http` in front of a normal `redis:7` container so the same SDK works unchanged.
If you don't need tenant-cache or rate-limiting yet, skip both and set `DISABLE_REDIS=true`
(see §8) — the middleware and platform modules no-op gracefully.

---

## 2. Prerequisites

| Item | Minimum | Notes |
|---|---|---|
| OS | Ubuntu 22.04 / 24.04 LTS | Debian-family assumed below |
| CPU / RAM | 2 vCPU / 4 GB | 4 vCPU / 8 GB comfortable with Postgres on-box |
| Disk | 40 GB SSD | DB + images + logs |
| Docker | 24+ with Compose v2 | `docker compose version` |
| Domain | one registrable domain | e.g. `erp.example.com` |
| Cloudflare (recommended) | DNS zone + API token | enables wildcard TLS via DNS-01 |

External accounts kept from the managed path: **Cloudflare R2 + Images** (uploads) and, if the
billing module is enabled, **Stripe**. Everything else Quickito needs runs on the box.

---

## 3. DNS

Quickito is multi-tenant by **subdomain** (`{slug}.erp.example.com`), so you need a wildcard record
plus the admin host:

```
*.erp.example.com    A    <server-ip>     ; all tenant subdomains
erp.example.com      A    <server-ip>     ; root / marketing
admin.erp.example.com A   <server-ip>     ; operator portal
```

A **wildcard host** (`*.erp.example.com`) cannot get a cert from HTTP-01 validation — use **DNS-01**.
Caddy's Cloudflare DNS plugin does this automatically (§6). If you serve only a single fixed tenant,
you can drop the wildcard and use HTTP-01 for the two concrete hosts instead.

---

## 4. `next.config` — enable standalone output

Add `output: "standalone"` so the Docker image ships only the traced runtime (no `node_modules` copy).
`apps/web/next.config.mjs` already sets `transpilePackages` and `serverExternalPackages` — keep those:

```js
const nextConfig = {
  output: "standalone",           // ← add this line
  transpilePackages: [ /* …unchanged… */ ],
  serverExternalPackages: ["@neondatabase/serverless"],
  // …unchanged…
};
export default nextConfig;
```

Do the same in `platform/apps/admin/next.config.*`. (These are the only source edits this guide
requires; the rest is infra files that live next to your deployment, not in the app repos.)

---

## 5. Dockerfiles

The monorepo is multi-repo (platform + vertical as siblings). Build context is the **parent dir**
so both repos are available. Multi-stage: install → `build:shared` → vertical build → slim runner.

`deploy/web.Dockerfile`:

```dockerfile
# syntax=docker/dockerfile:1
FROM node:20-slim AS base
RUN corepack enable && corepack prepare pnpm@9.1.4 --activate
WORKDIR /repo

# ---- deps + build ----
FROM base AS build
# Copy both sibling repos (build context = parent of platform/ and quickito/)
COPY platform ./platform
COPY quickito ./quickito
WORKDIR /repo/platform
RUN pnpm install --frozen-lockfile && pnpm build:shared
WORKDIR /repo/quickito
RUN pnpm install --frozen-lockfile \
 && VERTICAL_SCHEMA=quickito pnpm --filter @nimasu/web build

# ---- runtime (standalone) ----
FROM node:20-slim AS runner
ENV NODE_ENV=production
WORKDIR /app
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
# Next standalone output + static assets
COPY --from=build /repo/quickito/apps/web/.next/standalone ./
COPY --from=build /repo/quickito/apps/web/.next/static ./apps/web/.next/static
COPY --from=build /repo/quickito/apps/web/public ./apps/web/public
USER nextjs
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
```

`deploy/admin.Dockerfile` is identical except it builds `@nimasu/admin` in `platform/` and runs on
`3001` (`CMD ["node","apps/admin/server.js"]`, `EXPOSE 3001`).

`deploy/.dockerignore`:

```
**/node_modules
**/.next
**/.git
**/*.log
```

> **Migration-history caveat (Quickito).** `pnpm migrate` currently under-applies because the
> Drizzle `_journal.json` is stale (stops at `0006`) while SQL files run to `0012`. On a **fresh**
> DB, after migrating, apply `src/db/drizzle/0007`–`0012` directly with `psql` and record their
> hashes in `drizzle.__drizzle_migrations`. Track the journal repair as a prerequisite before
> relying on `pnpm migrate` in CI.

---

## 6. Caddy

`deploy/Caddyfile` — wildcard TLS via Cloudflare DNS-01, reverse-proxy by host, security headers:

```caddyfile
{
    email ops@example.com
}

# Tenant-facing app: root + all tenant subdomains
erp.example.com, *.erp.example.com {
    tls {
        dns cloudflare {env.CF_DNS_API_TOKEN}
    }
    encode zstd gzip
    header {
        Strict-Transport-Security "max-age=31536000; includeSubDomains"
        X-Content-Type-Options "nosniff"
        X-Frame-Options "SAMEORIGIN"
        Referrer-Policy "strict-origin-when-cross-origin"
        -Server
    }
    reverse_proxy web:3000
}

# Operator portal
admin.erp.example.com {
    tls {
        dns cloudflare {env.CF_DNS_API_TOKEN}
    }
    encode zstd gzip
    header {
        Strict-Transport-Security "max-age=31536000; includeSubDomains"
        X-Frame-Options "DENY"
        -Server
    }
    reverse_proxy admin:3001
}
```

Use a Caddy image that bundles the Cloudflare DNS plugin (e.g. build `FROM caddy:2-builder` with
`xcaddy build --with github.com/caddy-dns/cloudflare`, or a community image). `CF_DNS_API_TOKEN`
needs Zone→DNS→Edit on the zone.

---

## 7. docker-compose.yml

`deploy/docker-compose.yml`:

```yaml
name: quickito

services:
  caddy:
    image: your-registry/caddy-cloudflare:2   # Caddy + cloudflare DNS plugin
    restart: unless-stopped
    ports: ["80:80", "443:443"]
    environment:
      CF_DNS_API_TOKEN: ${CF_DNS_API_TOKEN}
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
      - caddy_config:/config
    depends_on: [web, admin]

  web:
    build:
      context: ..                 # parent of platform/ + quickito/
      dockerfile: deploy/web.Dockerfile
    restart: unless-stopped
    env_file: .env.production
    expose: ["3000"]              # NOT ports: — internal only
    depends_on:
      postgres: { condition: service_healthy }
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://localhost:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
      interval: 30s
      timeout: 5s
      retries: 3

  admin:
    build:
      context: ..
      dockerfile: deploy/admin.Dockerfile
    restart: unless-stopped
    env_file: .env.production
    expose: ["3001"]
    depends_on:
      postgres: { condition: service_healthy }

  postgres:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: ${PGUSER}
      POSTGRES_PASSWORD: ${PGPASSWORD}
      POSTGRES_DB: ${PGDATABASE}
    expose: ["5432"]              # internal only — never publish to host
    volumes:
      - pg_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${PGUSER} -d ${PGDATABASE}"]
      interval: 10s
      timeout: 5s
      retries: 5

  # ── Redis (omit both services + set DISABLE_REDIS=true if not needed) ──
  redis:
    image: redis:7-alpine
    restart: unless-stopped
    command: ["redis-server", "--requirepass", "${REDIS_PASSWORD}"]
    expose: ["6379"]
    volumes: [redis_data:/data]

  redis-rest:
    image: hiett/serverless-redis-http:latest
    restart: unless-stopped
    environment:
      SRH_MODE: env
      SRH_TOKEN: ${REDIS_REST_TOKEN}
      SRH_CONNECTION_STRING: "redis://:${REDIS_PASSWORD}@redis:6379"
    expose: ["80"]
    depends_on: [redis]

volumes:
  pg_data:
  redis_data:
  caddy_data:
  caddy_config:
```

Postgres and Redis use `expose:` (internal network) not `ports:` — they must **never** be reachable
from the public internet.

---

## 8. Environment (`.env.production`)

The env schema (`platform/packages/config/src/index.ts`) is shared across all verticals, so it marks
several education-only services as required even though **Quickito doesn't use them**. Options for
those: set throwaway placeholder values, or relax the schema to `.optional()` for a manufacturing-only
deployment. Do **not** use `SKIP_ENV_VALIDATION=true` in production — it disables all validation.

### Required (Quickito actually uses these)

```bash
# ── Database (points at the compose postgres service) ──
DATABASE_URL=postgresql://${PGUSER}:${PGPASSWORD}@postgres:5432/${PGDATABASE}
DATABASE_DIRECT_URL=postgresql://${PGUSER}:${PGPASSWORD}@postgres:5432/${PGDATABASE}
PGUSER=nimasu
PGPASSWORD=<strong-random>
PGDATABASE=nimasu

# ── Auth (sessions stored in Postgres) ──
BETTER_AUTH_SECRET=<32+ char random>
BETTER_AUTH_URL=https://erp.example.com
NEXT_PUBLIC_APP_URL=https://erp.example.com
PLATFORM_DOMAIN=erp.example.com

# ── App ──
NODE_ENV=production
VERTICAL_SCHEMA=quickito
ADMIN_SECRET=<48+ char random>          # the ONLY credential for admin portal

# ── File storage (Cloudflare R2 + Images) ──
R2_ACCOUNT_ID=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET_NAME=...
R2_PUBLIC_URL=https://files.erp.example.com
CF_IMAGES_ACCOUNT_ID=...
CF_IMAGES_API_TOKEN=...
CF_IMAGES_DELIVERY_URL=https://imagedelivery.net/<hash>
```

### Redis — pick one

```bash
# A) Self-hosted via the REST shim (rate-limiting + tenant cache ON)
UPSTASH_REDIS_REST_URL=http://redis-rest:80
UPSTASH_REDIS_REST_TOKEN=<REDIS_REST_TOKEN>
# plus REDIS_PASSWORD / REDIS_REST_TOKEN consumed by compose

# B) No Redis (tenant cache + rate-limit become no-ops)
DISABLE_REDIS=true
# still provide dummy UPSTASH_* values to satisfy schema, or relax schema
```

### Payments (only if the billing module is enabled)

```bash
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
```

### Schema-required but unused by Quickito → placeholders or relax schema

`MUX_*`, `HMS_*` (100ms), `LITELLM_*`, `ABLY_API_KEY` / `NEXT_PUBLIC_ABLY_API_KEY`, `RESEND_*`.
These power learnity (video, live classes, AI gateway, realtime, email). For a manufacturing-only box,
either give them dummy strings that satisfy the Zod shape or change them to `.optional()` in the config
package. See [05-infrastructure-overview.md](./05-infrastructure-overview.md#required-vs-optional-dependencies-per-vertical).

Store the file with tight perms: `chmod 600 deploy/.env.production`.

---

## 9. First boot

```bash
# On the server, with platform/ + quickito/ + deploy/ checked out
cd deploy
docker compose build
docker compose up -d postgres            # DB first
docker compose run --rm web sh -c \
  "cd /app && node -v"                    # sanity (image built)

# Run migrations + seed against the compose DB.
# Easiest: exec a one-off tooling container, or run from a repo checkout that
# can reach the DB. Using the quickito repo scripts (DATABASE_URL pointed at the box):
pnpm migrate
pnpm db:seed                              # creates the demo tenant + logins

docker compose up -d                      # bring up web, admin, caddy
```

> Remember the migration caveat in §5 — on a fresh DB apply `drizzle/0007`–`0012` manually if
> `pnpm migrate` stops short, then re-run `pnpm db:seed`.

Verify:

```bash
curl -s https://erp.example.com/api/health            # {"status":"ok",...}
curl -s https://admin.erp.example.com/api/health      # {"status":"ok",...}
# tenant resolves (demo tenant from seed):
curl -sI https://<demo-slug>.erp.example.com/ | head -1   # HTTP 200
```

---

## 10. Security hardening

| Area | Action |
|---|---|
| Firewall | `ufw default deny incoming`; allow `22/tcp`, `80/tcp`, `443/tcp` only. Nothing else. |
| SSH | Key-only (`PasswordAuthentication no`), non-root user, install `fail2ban`. |
| DB exposure | Postgres/Redis use `expose:` not `ports:` — unreachable from the internet. Confirm with `ss -tlnp` (only caddy on 80/443). |
| Secrets | `.env.production` `chmod 600`, owned by the deploy user; never commit. Generate with `openssl rand -base64 48`. |
| `ADMIN_SECRET` | 48+ chars; it is the sole operator credential. Rotate by editing env + `docker compose up -d admin` (invalidates all admin cookies). |
| `BETTER_AUTH_SECRET` | 32+ chars; rotating invalidates all user sessions. |
| OS updates | `unattended-upgrades` for security patches; reboot window documented. |
| TLS | Caddy auto-renews; HSTS header set. Keep `caddy_data` volume backed up (holds certs/keys). |
| Rate limiting | Keep Redis path (A) in production so `api-handler.ts` per-tenant limits are active; `DISABLE_REDIS=true` turns them off. |
| Headers | CSP optional but recommended — add to the Caddyfile `header` blocks once asset origins are enumerated. |
| Docker | Containers run as non-root (`USER nextjs`); keep the daemon patched; avoid mounting the Docker socket. |

---

## 11. Backups

Nightly logical dump pushed off-box (losing the server must not lose data):

```bash
# /etc/cron.daily/pg-backup  (chmod 700)
#!/usr/bin/env bash
set -euo pipefail
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
docker compose -f /opt/deploy/docker-compose.yml exec -T postgres \
  pg_dump -U "$PGUSER" "$PGDATABASE" | gzip > "/var/backups/qk-$STAMP.sql.gz"
# ship off-box (R2/S3), then prune local > 14 days
aws s3 cp "/var/backups/qk-$STAMP.sql.gz" "s3://my-backups/quickito/" --endpoint-url "$R2_S3_ENDPOINT"
find /var/backups -name 'qk-*.sql.gz' -mtime +14 -delete
```

- Also back up the `caddy_data` volume (TLS material) and `.env.production`.
- **Test restore** quarterly: `gunzip -c dump.sql.gz | docker compose exec -T postgres psql -U $PGUSER $PGDATABASE` into a throwaway DB.
- Document RPO (≤24 h with nightly dumps; tighten with WAL archiving if needed) and RTO.

---

## 12. Operations

```bash
# Update to latest code
cd /opt/deploy && git -C ../platform pull && git -C ../quickito pull
docker compose build web admin
docker compose up -d                      # rolling replace

# Rollback: build from a pinned git tag / previous image, up -d
# Logs
docker compose logs -f web
docker compose logs -f caddy              # TLS issuance problems show here
# Health
watch -n30 'curl -s https://erp.example.com/api/health'
```

**TLS not issuing?** Check the Cloudflare token scope and that `*.erp.example.com` DNS exists; Caddy
logs the DNS-01 challenge result. **502 from Caddy?** The `web`/`admin` container failed its
healthcheck — check its logs and the DB connection string.

---

## 13. When to graduate off a single box

A single server is a single point of failure. Move toward the managed topology
([02-deployment.md](./02-deployment.md)) when you need: zero-downtime deploys, DB HA / PITR, horizontal
scale, or multi-region. The migration path is incremental — externalise Postgres (→ Neon) and Redis
(→ Upstash) first (they already speak the same interfaces), then move the Node apps to a host like
Vercel/Fly. R2, Images and Stripe are unchanged across both topologies.

