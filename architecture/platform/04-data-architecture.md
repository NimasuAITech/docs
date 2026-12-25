# Data Architecture

## Tenancy Model: Shared Schema + Row-Level Security

**Decision**: One named Postgres schema **per vertical**, `tenant_id UUID NOT NULL` on every data table, PostgreSQL RLS as the isolation backstop. Tenants within a vertical share that vertical's schema.

Rejected:
- **Schema-per-tenant**: Running migrations across N tenant schemas requires orchestration infrastructure — a material ops burden for one developer.
- **DB-per-tenant**: Only justified for large enterprise clients paying enough to cover the operational cost.

### Self-contained schema per vertical

Each vertical is emitted into **one** self-contained Postgres schema that bundles a *copy* of the platform base tables (tenants, users, auth, billing, branding, audit, notifications, …) **plus** that vertical's own module tables. The education vertical lives in the `learnity` schema (platform + `edu_*` tables). A future `newvertical` would live in its own `newvertical` schema (platform + its module tables). There are **no cross-schema FKs** — every schema is a complete, independently-deployable unit, and platform data is *not* shared across verticals.

The schema name is a **build/generate-time parameter**, read from the `VERTICAL_SCHEMA` env var (default `learnity`) in `packages/db-core/src/schema/_schema.ts`:

```typescript
export const VERTICAL_SCHEMA = env?.VERTICAL_SCHEMA ?? "learnity";
export const learnity = pgSchema(VERTICAL_SCHEMA);
```

All schema files import the same `learnity` object, so its *identity* is stable while the underlying PG schema name is parameterized. At app **runtime** the ORM targets whatever `VERTICAL_SCHEMA` the process was started with — this is how a deployed vertical app talks only to its own schema. See `docs/architecture/platform/10-adding-a-vertical.md` for the full workflow, and the root `<id>.vertical.json` files (e.g. `learnity.vertical.json`) which are the source of truth for build/run scoping.

Each vertical owns its **own Drizzle migration history** in its db package (`verticals/<id>/db/drizzle/` with its own journal + snapshot). `pnpm vertical:migrate <id>` applies that package's `./drizzle` folder against its `VERTICAL_SCHEMA`. See [Build & Packaging](12-build-and-packaging.md).

---

## Multi-Tenant Data Isolation Flow

```mermaid
sequenceDiagram
    participant API as API Route
    participant wT as withTenant()
    participant PG as Neon Postgres<br/>(RLS enabled)

    API->>wT: withTenant(tenantId, async () => { ... })
    wT->>PG: BEGIN TRANSACTION
    wT->>PG: SELECT set_config('app.current_tenant_id', tenantId, true)
    wT->>PG: SELECT * FROM edu_courses WHERE ...<br/>[RLS policy adds: AND tenant_id = current_setting(...)]
    PG-->>wT: rows filtered to tenantId only
    wT->>PG: COMMIT
    wT-->>API: result
```

---

## The `withTenant()` Wrapper — Most Critical Function

Every DB operation goes through this. It sets the Postgres session variable before any query so RLS can enforce tenant isolation.

```typescript
// packages/db-core/src/client.ts — createTenantDb(schema)
export async function withTenant<T>(tenantId: string, fn: () => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT set_config('app.current_tenant_id', ${tenantId}, true)`);
    return fn();
  });
}
```

RLS policy applied to every data table:
```sql
ALTER TABLE <table> ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON <table>
  USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid);
```

Application code also always includes `where: eq(table.tenantId, ctx.tenantId)` — RLS is the backstop if a query accidentally omits the filter. Never call `db` directly outside `withTenant()`.

---

## Core Platform Entity Relationships

```mermaid
erDiagram
    tenants {
        uuid id PK
        text slug UK
        text name
        uuid plan_id FK
        text status
        timestamptz trial_ends_at
        text custom_domain
        jsonb metadata
    }

    users {
        uuid id PK
        text email UK
        text name
        text avatar_url
    }

    memberships {
        uuid id PK
        uuid tenant_id FK
        uuid user_id FK
        text role
    }

    plans {
        uuid id PK
        text name
        text billing_model
        jsonb features
        integer price_monthly
    }

    subscriptions {
        uuid id PK
        uuid tenant_id FK
        uuid plan_id FK
        text status
        timestamptz current_period_end
    }

    module_registry {
        uuid id PK
        text module_id UK
        jsonb manifest
        boolean is_core
    }

    tenant_modules {
        uuid id PK
        uuid tenant_id FK
        text module_id FK
        text status
        jsonb config
    }

    tenants ||--o{ memberships : "has members"
    users ||--o{ memberships : "belongs to"
    tenants ||--o{ subscriptions : "has subscription"
    plans ||--o{ subscriptions : "governs"
    tenants ||--o{ tenant_modules : "has installed"
    module_registry ||--o{ tenant_modules : "registered as"
```

---

## Core Platform Tables

```
tenants
  id              uuid PK
  slug            text UNIQUE              -- subdomain identifier
  name            text
  plan_id         uuid FK plans
  status          enum(trial|active|suspended|cancelled)
  trial_ends_at   timestamptz
  custom_domain   text UNIQUE NULLABLE
  branding        jsonb                    -- {logo_url, primary_color, …} (denormalized cache)
  metadata        jsonb                    -- institution_type, etc.
  created_at      timestamptz

users
  id              uuid PK
  email           text UNIQUE GLOBALLY     -- no tenant_id; users are global
  name            text
  avatar_url      text
  email_verified  boolean
  created_at      timestamptz

memberships
  id              uuid PK
  tenant_id       uuid FK tenants          -- RLS applies
  user_id         uuid FK users
  role            enum(owner|admin|member)
  invited_by      uuid FK users NULLABLE
  joined_at       timestamptz
  UNIQUE(tenant_id, user_id)

module_registry
  id              uuid PK
  module_id       text UNIQUE
  manifest        jsonb
  is_core         boolean
  created_at      timestamptz

tenant_modules
  id              uuid PK
  tenant_id       uuid FK tenants          -- RLS applies
  module_id       text FK module_registry
  status          enum(active|disabled|installing|failed)
  config          jsonb
  installed_at    timestamptz
  installed_by    uuid FK users
  UNIQUE(tenant_id, module_id)
```

---

## Branding Module Tables

```
branding_configs
  id                uuid PK
  tenant_id         uuid FK tenants
  logo_url          text
  favicon_url       text
  primary_color     text
  secondary_color   text
  accent_color      text
  font_family       text
  custom_css        text                   -- Enterprise plan only
  email_from_name   text
  email_reply_to    text
  updated_at        timestamptz
```

---

## Audit Module Tables

```
audit_logs
  id              uuid PK
  tenant_id       uuid FK tenants
  actor_user_id   uuid FK users NULLABLE
  actor_ip        inet
  actor_ua        text
  module_id       text                     -- which module fired this event
  action          text                     -- 'course.created', 'member.invited', 'telemetry:page.view', …
  resource_type   text
  resource_id     uuid NULLABLE
  metadata        jsonb
  created_at      timestamptz
  -- Append-only. NEVER updated or deleted. Partition by month at scale.
  -- Actions prefixed 'telemetry:' are browser/server telemetry events (no new table needed).
  INDEX(tenant_id, created_at)             -- used by admin analytics queries
```

---

## Feature Flags Module Tables

```
feature_flag_definitions
  id              uuid PK
  flag            text UNIQUE
  description     text
  default_value   boolean

feature_flag_overrides
  id              uuid PK
  tenant_id       uuid FK tenants
  flag            text
  value           boolean
  reason          text
  set_by          uuid FK users
  created_at      timestamptz
  UNIQUE(tenant_id, flag)
```

---

## File Service Module Tables

```
file_assets
  id              uuid PK
  tenant_id       uuid FK tenants
  module_id       text                     -- which module owns this file
  provider        enum(r2|cloudflare_images|mux)
  key             text                     -- R2 object key, Cloudflare Images ID, or Mux asset ID
  filename        text
  mime_type       text
  size_bytes      bigint
  public_url      text NULLABLE            -- CDN URL for images; null for private files
  metadata        jsonb                    -- Mux: {assetId, playbackId, duration}
  created_by      uuid FK users
  created_at      timestamptz

storage_usage
  id              uuid PK
  tenant_id       uuid FK tenants UNIQUE
  total_bytes     bigint DEFAULT 0
  updated_at      timestamptz
  -- Denormalized counter. Updated on every upload/delete.
```

---

## Payments Module Tables

```
payment_providers
  id                    uuid PK
  tenant_id             uuid FK tenants
  provider              enum(stripe|razorpay|paddle)
  account_id            text               -- Stripe customer ID, Razorpay account, etc.
  connect_account_id    text NULLABLE      -- Stripe Connect (marketplace)
  status                text
  metadata              jsonb

plans
  id                    uuid PK
  name                  text
  billing_model         enum(flat|per_seat|usage|marketplace)
  provider_product_ids  jsonb              -- {stripe: 'prod_x', paddle: 'prod_y'}
  price_monthly         integer NULLABLE   -- cents
  price_per_unit        integer NULLABLE   -- cents per seat / unit
  provider_meter_ids    jsonb NULLABLE     -- for usage-based
  features              jsonb              -- {max_seats: 10, has_custom_domain: false, …}
  is_public             boolean

subscriptions
  id                          uuid PK
  tenant_id                   uuid FK tenants
  plan_id                     uuid FK plans
  provider                    text
  provider_subscription_id    text UNIQUE
  status                      enum(trialing|active|past_due|cancelled)
  current_period_start        timestamptz
  current_period_end          timestamptz
  seat_count                  integer DEFAULT 1

payment_transactions
  id                    uuid PK
  tenant_id             uuid FK tenants
  provider              text
  provider_payment_id   text
  amount                integer            -- cents
  currency              text
  status                text
  metadata              jsonb
  created_at            timestamptz

usage_events
  id                        uuid PK
  tenant_id                 uuid FK tenants
  module_id                 text
  event_type                text
  quantity                  numeric
  provider_meter_event_id   text NULLABLE
  occurred_at               timestamptz
  INDEX(tenant_id, module_id, event_type, occurred_at)
```

---

## AI Gateway Module Tables

```
ai_usage_events
  id                  uuid PK
  tenant_id           uuid FK tenants
  model               text
  prompt_tokens       integer
  completion_tokens   integer
  cost_usd            numeric(10,6)
  metadata            jsonb
  created_at          timestamptz
  INDEX(tenant_id, created_at)

ai_tenant_config
  id                          uuid PK
  tenant_id                   uuid FK tenants UNIQUE
  allowed_models              text[]
  monthly_cost_cap_usd        numeric(10,2)
  current_month_cost_usd      numeric(10,2) DEFAULT 0
  updated_at                  timestamptz
```

