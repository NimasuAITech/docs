# Platform Overview

## Context

Building a reusable, extensible multi-tenant SaaS platform. Phase 0 is the platform core (no vertical product yet). The core is composed of independent, installable modules. Two product verticals follow: Education/LMS (P1) and eCommerce (P2). The module registry supports runtime installation of new modules. Solo developer with AI assistance.

---

## High-Level Architecture

```mermaid
graph LR
    subgraph "Platform Core (packages/ + platform/)"
        Core["_core<br/>Tenant · Auth · RBAC<br/>Module Registry"]
        Modules["Platform Modules<br/>Branding · Audit · Flags<br/>File Service · Payments<br/>AI Gateway · Notifications"]
    end

    subgraph "Shared Packages"
        UI["packages/ui<br/>Radix UI components<br/>ThemeProvider"]
    end

    subgraph "Verticals (verticals/)"
        Edu["Learnity (Education)<br/>7 modules + apps/mobile + packages/api-client"]
        Quick["Quickito (Manufacturing)<br/>qk-enquiry, …"]
        Future["Future<br/>verticals…"]
    end

    subgraph "Apps"
        WebApp["{vertical}/apps/web<br/>Tenant product<br/>tenant.platform.com"]
        AdminApp["platform/apps/admin<br/>Operator portal<br/>admin.platform.com"]
        MobileApp["learnity/apps/mobile<br/>iOS + Android<br/>Expo Router"]
    end

    Core --> Modules
    Modules --> Edu
    Modules --> Quick
    Modules --> Future
    UI --> WebApp
    UI --> AdminApp
    UI --> MobileApp
    Edu --> WebApp
    Edu --> MobileApp
    Quick --> WebApp
    Core --> AdminApp
```

---

## Two-App Design

The platform runs as two separate Next.js deployments on Vercel:

| | `apps/web` | `apps/admin` |
|---|---|---|
| **URL** | `{tenant}.platform.com` | `admin.platform.com` |
| **Audience** | Students, teachers, institution admins | Platform operator (you) |
| **Auth** | Better Auth (per-user sessions, Postgres) | Shared `ADMIN_SECRET` env var cookie |
| **Tenant scope** | One tenant per request (subdomain-resolved) | Cross-tenant — sees and mutates all tenants |
| **Middleware** | Resolves tenant from subdomain → Redis cache → DB | Checks `admin_token` cookie = `ADMIN_SECRET` |
| **Key actions** | Course player, assignments, live classes, messaging | Provision tenants, install modules, override flags, edit branding |
| **Public routes** | `/` marketing, `/sign-in` | `/learnity-marketing` (education SPA), `/login` |

---

## Technology Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js 14+ App Router** | Server components + middleware = tenant routing for free; best AI code generation quality |
| Database | **Neon serverless Postgres** | Scales to zero, Postgres RLS, branching for dev/staging, zero ops |
| ORM | **Drizzle ORM** | SQL-first, schema = TypeScript types, no code generation step, RLS-friendly |
| Auth | **Better Auth** (self-hosted) | Email + password (`emailAndPassword`) + `bearer()` for native clients; multi-tenancy via our own `tenants` + `memberships` tables and `withTenant()` (organization plugin intentionally disabled). Full data ownership, $0 vs Clerk's per-MAU pricing. |
| Admin Auth | **Shared secret (`ADMIN_SECRET`)** | Zero ops, no user DB for internal tool; rotate env var to revoke |
| UI Components | **Radix UI + packages/ui** | Accessible primitives, shared by web, admin, and mobile via NativeWind |
| Mobile | **Expo 51 + Expo Router + NativeWind** | File-based routing, Tailwind-style styling, shared API hooks |
| Billing | **Stripe + Razorpay + Paddle** | Stripe (global), Razorpay (India), Paddle (EU VAT); abstracted behind `PaymentProvider` interface |
| Background Jobs | **Inngest** | Serverless, zero ops, durable execution, step functions, retry + observability built in |
| Object Storage | **Cloudflare R2** | Zero egress fees; S3-compatible SDK |
| Image Transforms | **Cloudflare Images** | On-the-fly resize/optimize/format, served via CDN, zero egress |
| Video | **Mux** | Per-minute billing, HLS, captions — store asset ID on record |
| AI Gateway | **LiteLLM on Fly.io** | Routes to any LLM provider (OpenAI, Anthropic, Gemini), per-tenant metering, platform-owned keys |
| Hosting | **Vercel** | Zero-config Next.js, preview deploys per PR, edge middleware; two projects (web + admin) |
| DNS / Custom Domains | **Cloudflare** | Wildcard subdomain + Cloudflare for SaaS for custom tenant domains |
| Email | **Resend + React Email** | React components as emails, excellent deliverability |
| Cache / Rate-Limit | **Upstash Redis** | Serverless Redis; tenant resolution cache, branding cache, rate limiting |
| Theme | **Cookie-persisted ThemeProvider** | SSR-safe dark/light mode via `theme` cookie; no flash on reload |
| Monitoring | **Sentry** (errors) + **Axiom** (logs) + **Vercel Analytics** | Full observability triangle at near-zero cost |
| Monorepo | **pnpm workspaces** | Start simple; add Turborepo when build times become a problem |

---

## Cost Model

| Tenants | Monthly Infra Cost |
|---|---|
| 0 | $0 |
| 10 | ~$10–20 |
| 50 | ~$75–150 |
| 200 | ~$300–500 |

All services start on free tiers. Cost scales linearly — no pricing cliffs until hundreds of tenants.

---

## AI-Assisted Development Notes

- Define Drizzle schema first for each module → query helpers → API routes → UI
- Use `packages/types/` interfaces as the contract before implementation
- One module per session produces better AI output than broad requests
- Add a lint rule to catch any `db` usage outside `withTenant()` — prevents tenant data leakage
- Commit `db/schema/` and run migration before building module logic on top
- Every new module must implement `ModuleManifest` before writing any feature code
- `apps/admin` is the only place that may use `db` directly without `withTenant()` — it intentionally reads across all tenants

