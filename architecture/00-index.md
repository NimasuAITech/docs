# Architecture Documentation Index

> **Engineering operations docs** (local dev, deployment, CI/CD, testing) live in [`../engineering/`](../engineering/00-index.md)

## Structure

```
docs/architecture/
├── 00-index.md                          ← This file
├── platform/                            ← Platform + multi-repo model
│   ├── 01-overview.md                   ← Tech stack, cost model, dev approach
│   ├── 02-monorepo-structure.md         ← Multi-repo layout, conventions, file: links
│   ├── 03-platform-module-system.md     ← ModuleManifest contract, module registry
│   ├── 04-data-architecture.md          ← withTenant(), RLS, all platform DB tables
│   ├── 05-tenant-routing.md             ← Subdomain routing, middleware, caching
│   ├── 06-auth-and-rbac.md              ← Better Auth, session strategy, RBAC hierarchy
│   ├── 07-platform-modules.md           ← Branding, Audit, Feature Flags, File Service, AI Gateway, Payments, Notifications
│   ├── 09-trade-offs.md                 ← Key platform architectural decisions
│   ├── 10-adding-a-vertical.md          ← New vertical from the sample repo
│   ├── 11-skeleton-and-verticals.md     ← Vertical-owned apps/web
│   ├── 12-build-and-packaging.md        ← Pre-built @nimasu/* packages + file: links
│   └── 13-multi-repo-workflow.md        ← Cross-repo dev workflow (no vendor/sync)
└── verticals/
    ├── learnity/                        ← Learnity (Education) vertical
    │   ├── 10-overview.md               ← Vertical scope + module map
    │   ├── 11-roles-and-permissions.md  ← Edu RBAC + can()
    │   ├── 12-module-manifests.md       ← edu-* module manifests
    │   ├── 13-database-schema.md        ← edu-db tables
    │   ├── 14-live-classes.md           ← 100ms live class flows
    │   ├── 15-messaging.md              ← Ably-backed channels + announcements
    │   ├── 16-ai-integrations.md        ← AI-gateway usage for edu
    │   ├── 17-phased-rollout.md         ← Delivery plan
    │   ├── 18-trade-offs.md             ← Edu-specific decisions
    │   ├── mockui/                      ← Screen-by-screen UI reference
    │   └── user-manual/                 ← End-user guide
    └── quickito/                        ← Quickito (Manufacturing) vertical
        ├── 10-overview.md               ← Vertical scope + module map
        ├── 17-phased-rollout.md         ← 13-phase delivery plan
        └── 20-mobile-app.md             ← Expo mobile scope + screens per phase
```

The **repos** themselves are independent git checkouts, siblings under one parent dir:

```
NimasuMultiVentures/
├── platform/          shared @nimasu/* packages + platform modules + apps/admin + tooling
├── learnity/          Learnity (Education) vertical — owns its own apps/web, apps/mobile, packages/api-client
├── quickito/          Quickito (Manufacturing) vertical — owns its own apps/web, apps/mobile, packages/api-client
├── sample-vertical/   minimal template for starting a new vertical
└── docs/              this documentation site (GitHub Pages)
```

---

## System Architecture Overview

```mermaid
graph TB
    subgraph Internet
        Browser["Browser / Mobile App"]
        TenantDNS["tenant.platform.com<br/>or shop.acme.com"]
        AdminDNS["admin.platform.com"]
        EduDNS["admin.platform.com/learnity-marketing<br/>(public SPA — no auth)"]
    end

    subgraph Cloudflare
        CF["Cloudflare DNS<br/>+ Cloudflare for SaaS<br/>(TLS + custom tenant domains)"]
    end

    subgraph Vercel["Vercel (two separate deployments)"]
        subgraph WebApp["apps/web — tenant product"]
            MW["middleware.ts<br/>Tenant Resolution<br/>(Edge Runtime)"]
            NextApp["Next.js App Router<br/>Server Components · API Routes<br/>SSR per-tenant"]
        end
        subgraph AdminApp["apps/admin — platform operator portal"]
            AdminMW["middleware.ts<br/>ADMIN_SECRET cookie check<br/>(Edge Runtime)"]
            AdminNext["Next.js App Router<br/>Tenant management · Module overrides<br/>Feature flags · Branding · Health"]
        end
    end

    subgraph Mobile["Expo (React Native)"]
        MobileApp["learnity/apps/mobile<br/>Quickito/apps/mobile<br/>iOS + Android · NativeWind · Expo Router"]
    end

    subgraph FlyIO["Fly.io"]
        LiteLLM["LiteLLM proxy<br/>apps/ai-gateway<br/>Always-on, ~$5/mo"]
    end

    subgraph Storage
        Neon["Neon Postgres<br/>(Per-vertical schema + RLS)"]
        Redis["Upstash Redis<br/>(Cache + Rate Limits)"]
        R2["Cloudflare R2<br/>(Documents)"]
        CFImg["Cloudflare Images<br/>(Avatars, Covers)"]
        Mux["Mux<br/>(Video HLS)"]
    end

    subgraph Services
        Inngest["Inngest<br/>(Background Jobs)"]
        Resend["Resend<br/>(Transactional Email)"]
        Ably["Ably<br/>(WebSocket / Real-time)"]
        HMS["100ms.live<br/>(Live Video WebRTC)"]
        Sentry["Sentry + Axiom<br/>(Observability)"]
    end

    Browser --> TenantDNS
    Browser --> AdminDNS
    TenantDNS --> CF
    CF -->|"X-Tenant-Domain header"| MW
    MW -->|"x-tenant-id headers"| NextApp
    MW <-->|"Tenant cache"| Redis
    NextApp <-->|"withTenant() + RLS"| Neon
    NextApp <--> R2
    NextApp <--> CFImg
    NextApp <--> Mux
    NextApp --> Inngest
    NextApp <-->|"Real-time subscribe"| Ably
    NextApp <--> HMS
    NextApp -->|"AI requests"| LiteLLM
    Inngest --> Resend
    Inngest --> Neon
    LiteLLM --> LLMProviders["OpenAI / Anthropic / Gemini"]
    AdminDNS --> AdminMW
    AdminMW --> AdminNext
    AdminNext <--> Neon
    AdminNext <--> Redis
    MobileApp <-->|"REST + React Query"| NextApp
```

---

## Apps at a Glance

| App | URL | Who uses it | Auth | Purpose |
|---|---|---|---|---|
| `apps/web` | `{tenant}.platform.com` | Students, teachers, institution admins | Better Auth (per-user sessions) | The tenant-facing product — course player, assignments, live classes, messaging |
| `apps/admin` | `admin.platform.com` | Platform operator (you) | `ADMIN_SECRET` shared cookie | Internal backstage — provision tenants, override modules/flags/branding, health monitoring |
| `apps/admin/learnity-marketing` | `admin.platform.com/learnity-marketing` | Prospective customers | None (public) | Education landing page + self-service trial signup |
| `learnity/apps/mobile` | iOS / Android | Students, teachers | Better Auth (token via `bearer()` plugin) | Native mobile client sharing `@nimasu/api-client` hooks |

---

## Repos at a Glance

| Repo | Contains | Consumed by |
|---|---|---|
| `platform` | Pre-built `@nimasu/*` packages (auth, config, db-core, types, ui), platform modules, `apps/admin`, tooling | Every vertical (via `file:../platform/...`) |
| `learnity` | `apps/web` + `apps/mobile` (Expo) + `packages/api-client` (React Query hooks) + `src/modules/edu-*` + `src/db` (`@nimasu/edu-db`) | Runs standalone against `../platform` |
| `quickito` | `apps/web` + `apps/mobile` (Expo) + `packages/api-client` (React Query hooks) + `src/modules/qk-*` + `src/db` (`@nimasu/qk-db`) | Runs standalone against `../platform` |
| `sample-vertical` | Minimal one-module template | Copy to start a new vertical |

---

## Critical Files

1. `<vertical>/apps/web/middleware.ts` — tenant resolution on every request; bugs here affect all tenants
2. `platform/apps/admin/middleware.ts` — `ADMIN_SECRET` gate; controls all access to operator portal
3. `platform/packages/db-core/src/client.ts` — `createTenantDb()` + `withTenant()` RLS wrapper; the multi-tenant data isolation boundary
4. `platform/platform/_core/registry/` — module manifest registry; drives all dynamic platform behavior
5. `platform/platform/payments/interface.ts` — the PaymentProvider contract all providers implement
6. `platform/platform/ai-gateway/client.ts` — token metering + cost cap; called for every AI request
7. `platform/packages/auth/src/server.ts` — Better Auth config (email+password, `bearer()` for native clients; validateSchema disabled)
8. `<vertical>/package.json` `pnpm.overrides` — the `file:../platform/...` links + React/drizzle dedup that make the cross-repo build work
9. `learnity/src/modules/edu-shared/permissions.ts` — `can()` function; every edu module depends on it
10. `learnity/apps/web/lib/active-vertical.ts` + `active-db.ts` — wire the vertical's modules + typed db into its app

