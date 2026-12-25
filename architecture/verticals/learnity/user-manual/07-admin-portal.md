# Admin Portal

The Admin Portal (`http://localhost:3001`) is the platform operator's control panel. It is separate from the tenant-facing app and is not visible to institution users.

---

## Signing In

Navigate to `http://localhost:3001`. You are prompted for the admin secret (set by `ADMIN_SECRET` in `apps/admin/.env.local`).

Demo/dev secret: `smoke-test-admin-secret-48-chars-long-ok-yes`

Once signed in, the session lasts 8 hours. The token is stored as an `httpOnly` cookie.

---

## Navigation

```
┌──────────────────────────────────────────────────────┐
│  [L] Learnity Admin                    [theme] [out] │
├──────────┬───────────────────────────────────────────┤
│ Tenants  │  Main content area                        │
│ Platform │                                           │
│ Health   │                                           │
│ Settings │                                           │
└──────────┴───────────────────────────────────────────┘
```

---

## Tenants

**Path:** `/tenants`

Shows a table of all tenants on the platform:

| Column | Description |
|---|---|
| Name | Institution name |
| Slug | Subdomain (e.g. `demo` → `demo.localhost:3000`) |
| Status | `active`, `suspended`, `trial` |
| Plan | Assigned billing plan |
| Members | Count of active users |
| Created | Date provisioned |

### Creating a Tenant

Click **+ New Tenant** to open the 3-step wizard:

**Step 1 — Basic info**
- Institution name
- Subdomain slug (must be URL-safe, unique)
- Status (default: `active`)

**Step 2 — Plan**
- Select from Starter / Growth / Enterprise

**Step 3 — Modules**
- Toggle which modules to install; checkboxes default to the plan's module set

Click **Create Tenant** to provision. The new tenant appears immediately at `{slug}.localhost:3000`.

### Tenant Detail

Click a tenant row to open its detail page:

```
┌──────────────────────────────────────────────────────┐
│  Demo School (demo)  ·  active  ·  Enterprise        │
│  [ Suspend ]  [ Edit ]                               │
├──────────────────────────────────────────────────────┤
│  Tabs: Overview | Analytics | Modules | Feature Flags│
│       | Branding | Settings                          │
└──────────────────────────────────────────────────────┘
```

**Overview tab** — member count, live link, plan info

**Analytics tab** — per-tenant telemetry dashboard (see [Analytics](#analytics) below)

**Modules tab** — install/uninstall modules for this tenant individually

**Feature Flags tab** — override any feature flag for this tenant (platform override takes precedence over tenant self-service)

**Branding tab** — set logo, primary color, custom CSS on behalf of the tenant

**Danger zone** — Suspend / Cancel tenant; Delete tenant (requires typing the slug to confirm)

---

## Analytics

**Path:** `/tenants/{id}/analytics`

Per-tenant telemetry dashboard. Accessible via the **Analytics** tab on any tenant detail page.

| Card | Window | Description |
|---|---|---|
| Total Events | Last 30 days | All telemetry events combined |
| Active Users | Last 7 days | Distinct users who triggered any event |
| Avg Session | Last 30 days | Average time-on-page in minutes |
| Top Feature | Last 30 days | Most-clicked `data-track` element name |

Below the cards:

- **Events sparkline** — Unicode bar chart of daily event volume over the last 14 days
- **Top Pages** — horizontal bar chart of the 5 most-visited paths (by `telemetry:page.view` count)
- **Feature Clicks** — horizontal bar chart of the 5 most-clicked features (by `telemetry:feature.click` count)
- **Daily Breakdown** — table of event counts per day for the last 14 days

Data appears as soon as users interact with the tenant's platform. Events are collected automatically — no instrumentation required beyond loading the dashboard.

---

## Platform Health

```
┌──────────────────────────────────────────────────────┐
│  Platform Health                    Last check: now  │
├──────────────────────────────────────────────────────┤
│  Database         ● OK  (23ms)                       │
│  Redis            ● OK  (4ms)                        │
│  R2 Storage       ○ SKIP (SKIP_ENV_VALIDATION)       │
│  Stripe           ○ SKIP (stub key)                  │
│  Mux Video        ○ SKIP (stub key)                  │
│  100ms Live       ○ SKIP (stub key)                  │
├──────────────────────────────────────────────────────┤
│  Environment Variables                               │
│  DATABASE_URL        ✓  set                          │
│  BETTER_AUTH_SECRET  ✓  set                          │
│  PLATFORM_DOMAIN     ✓  set                          │
│  R2_BUCKET           ✗  missing / stub               │
│  STRIPE_SECRET_KEY   ✗  missing / stub               │
└──────────────────────────────────────────────────────┘
```

Red indicators require attention before going to production. Green is ready.

---

## Platform Settings

**Path:** `/settings`

Global platform configuration:

- **Platform name** — shown in the marketing page header
- **Support email** — displayed on tenant error pages
- **Default plan** — plan assigned to new tenants created via self-service signup
- **Maintenance mode** — redirect all tenant subdomains to a maintenance page

---

## Education Marketing Page

**Path:** `/learnity-marketing` (public, no login required)

A public-facing landing page for institutions to sign up for a trial. Includes:
- Feature highlights
- Pricing table
- Self-service trial signup form that provisions a new tenant via `POST /api/tenants`

This page lives inside `apps/admin` but is publicly accessible — no `admin_token` cookie required.

---

## Audit Logs

**Path:** `/audit`

Chronological log of all admin actions (tenant creation, module installs, flag overrides, suspensions). Each entry shows:
- Timestamp
- Action type
- Target (tenant slug or platform)
- Performed by (admin session identifier)

Logs are read-only and cannot be deleted.

