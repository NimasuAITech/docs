# Platform Modules

## Landing Page Module

Each tenant can publish a branded public landing page at their subdomain root (`acme.platform.com/`). When the `landing-page` module is installed and published, unauthenticated visitors see the tenant's custom page instead of being redirected to sign-in.

**Package:** `@nimasu/platform-landing-page`

**DB table:** `tenant_landing_configs` — `headline`, `tagline`, `body_text`, `cta_label`, `cta_href`, `published`, `updated_at`

**Settings:** Settings → Landing Page tab (shown when module is active)

**Behavior:**
- Module installed + `published=true` → renders `TenantLandingView` with brand colors from `branding_configs`
- Module not installed, or `published=false` → `redirect("/sign-in")`
- Uses `branding.primaryColor` + `branding.logoUrl` (falls back to tenant initial letter)

**Admin portal:** Tenants → [tenant] → Landing Page tab — operator can configure and publish the page

**Route:** `apps/web/app/(tenant-landing)/page.tsx` (public, no auth required). Lives in its own route group so it coexists with `(marketing)/home/page.tsx` at the same URL path `/` — middleware rewrites `/` → `/home` when no tenant slug is detected (see [Tenant Routing](05-tenant-routing.md)).

---

## Branding Module

Tenants configure branding via Settings → Branding. The `BrandingProvider` React context wraps the entire tenant dashboard and injects CSS custom properties from `branding_configs`.

```typescript
// platform/branding/service.ts
export async function getBranding(tenantId: string): Promise<BrandingConfig> {
  // Cached in Upstash with TTL 10min. Invalidated on update.
  return cache.get(`branding:${tenantId}`, () =>
    db.query.brandingConfigs.findFirst({ where: eq(brandingConfigs.tenantId, tenantId) })
  );
}
```

Features: logo, favicon, primary/secondary/accent colors, font family, email branding, custom CSS (Enterprise only).

---

## Feature Flags Module

### Evaluation Flow

```mermaid
flowchart TD
    A["hasFeature(tenantId, flag)"] --> B{"Redis: override<br/>for this tenant?"}
    B -->|Yes| C["Return override value"]
    B -->|No| D{"Redis: plan<br/>feature value?"}
    D -->|Yes| E["Return plan value"]
    D -->|No| F["Return FLAG_DEFAULTS[flag]<br/>global default"]
```

Three-tier evaluation — highest priority first:

1. `feature_flag_overrides` table — super-admin or tenant-level override
2. `plans.features` JSONB — plan entitlement
3. `feature_flag_definitions.default_value` — global default

```typescript
// platform/feature-flags/evaluate.ts
export async function hasFeature(tenantId: string, flag: FeatureFlag): Promise<boolean> {
  const override = await getOverride(tenantId, flag);     // Redis-cached, TTL 5min
  if (override !== null) return override;
  const planValue = await getPlanFeature(tenantId, flag); // Redis-cached
  if (planValue !== null) return planValue;
  return FLAG_DEFAULTS[flag] ?? false;
}
```

### Admin UI

Global flags page (`/flags` in the platform admin portal):
- Lists all `feature_flag_definitions` with description, default value, and per-flag override count.
- **Create** — modal form: flag key (regex `[a-zA-Z0-9_:]+`), description, default value toggle. `POST /api/flags` returns 409 if the key already exists.
- **Edit** — inline row editing of description and default value. `PATCH /api/flags/[flag]`.
- **Delete** — inline confirmation warning that all tenant overrides will also be deleted. `DELETE /api/flags?flag=...`.

Per-tenant flags page (`/tenants/[id]/flags`): lists current overrides for one tenant and lets operators set flag values (`POST /api/tenants/[id]/flags`).

`setOverride()` accepts `setBy: string | null` — the `set_by` column is a `uuid` and admin-initiated calls must pass `null`.

---

## File Service Module

### Provider Routing

```mermaid
flowchart LR
    Caller["Module code<br/>e.g. edu-assignments"] --> FS["file-service/service.ts<br/>upload(params)"]

    FS --> TypeCheck{type?}
    TypeCheck -->|document| R2["Cloudflare R2<br/>Private<br/>Signed URLs"]
    TypeCheck -->|image| CFImg["Cloudflare Images<br/>Public CDN<br/>URL transforms"]
    TypeCheck -->|video| Mux["Mux<br/>HLS playback<br/>mux-player-react"]

    FS --> Quota["quota.ts<br/>Check + update<br/>storage_usage"]
    FS --> DB["INSERT file_assets<br/>record"]
    DB --> Caller2["Returns FileAsset<br/>{id, url, key, ...}"]
```

### API

```typescript
// platform/file-service/service.ts
export async function upload(params: {
  tenantId: string;
  moduleId: string;
  file: File | Buffer;
  type: 'document' | 'image' | 'video';
  access: 'private' | 'public';
}): Promise<FileAsset>

export async function getSignedUrl(
  assetId: string,
  tenantId: string,
  ttlSeconds: number
): Promise<string>

export async function deleteFile(assetId: string, tenantId: string): Promise<void>
```

| File Type | Provider | Access |
|---|---|---|
| Documents, attachments, exports | Cloudflare R2 | Private (signed URL) |
| Images (course covers, avatars) | Cloudflare Images | Public CDN with transforms |
| Video | Mux | HLS playback via Mux player |

Storage quota limit read from `plans.features.max_storage_bytes`. `getSignedUrl()` re-validates tenant ownership before signing.

---

## AI Gateway Module

### Request Flow

```mermaid
sequenceDiagram
    participant Module as Vertical Module<br/>(e.g. edu-assignments)
    participant Client as ai-gateway/client.ts
    participant Redis as Upstash Redis<br/>(rate limit)
    participant DB as Neon Postgres<br/>(cost config + logging)
    participant LiteLLM as LiteLLM (Fly.io)
    participant Provider as OpenAI / Anthropic / Gemini

    Module->>Client: chat(tenantId, messages, {model, moduleId})
    Client->>DB: SELECT ai_tenant_config WHERE tenant_id=?
    DB-->>Client: {monthly_cost_cap_usd, current_month_cost_usd, allowed_models}
    Client->>Client: enforceCapLimit() — throw if cap reached
    Client->>LiteLLM: POST /chat/completions {model, messages}
    LiteLLM->>Provider: forward to selected provider
    Provider-->>LiteLLM: completion + usage {prompt_tokens, completion_tokens}
    LiteLLM-->>Client: response
    Client->>DB: INSERT ai_usage_events {tokens, cost_usd}
    Client->>DB: UPDATE ai_tenant_config SET current_month_cost_usd += cost
    Client-->>Module: ChatResponse
```

```typescript
// platform/ai-gateway/client.ts
export async function chat(
  tenantId: string,
  messages: ChatMessage[],
  options: { model: AllowedModel; moduleId: string }
): Promise<ChatResponse> {
  await enforceCapLimit(tenantId); // throws if monthly cost cap reached
  const response = await litellm.chat({ messages, model: options.model });
  await recordUsage(tenantId, options.moduleId, response.usage);
  return response;
}
```

Controls:
- `ai_tenant_config.allowed_models` — which models this tenant can use (set by plan + super-admin override)
- `ai_tenant_config.monthly_cost_cap_usd` — hard limit; requests are rejected once reached
- `ai_usage_events` — per-request log with token counts and estimated cost

---

## Payments Module

### Provider Architecture

```mermaid
flowchart TD
    App["Application Code<br/>getProvider(tenantId)"] --> Interface["PaymentProvider<br/>interface.ts"]

    Interface --> Stripe["Stripe Provider<br/>Global / default<br/>Flat + per-seat + usage<br/>+ marketplace (Connect)"]
    Interface --> Razorpay["Razorpay Provider<br/>India-domiciled tenants<br/>INR / UPI"]
    Interface --> Paddle["Paddle Provider<br/>EU tenants<br/>Merchant-of-record<br/>VAT handled by Paddle"]

    subgraph "Webhook Normalization"
        SW["Stripe webhook"] --> Norm["webhooks.ts<br/>normalizeWebhookEvent()"]
        RW["Razorpay webhook"] --> Norm
        PW["Paddle webhook"] --> Norm
        Norm --> Pipeline["Single subscription<br/>lifecycle pipeline"]
    end
```

```typescript
// platform/payments/interface.ts
export interface PaymentProvider {
  createCustomer(tenantId: string, email: string): Promise<string>;
  createSubscription(params: CreateSubscriptionParams): Promise<Subscription>;
  updateSubscription(params: UpdateSubscriptionParams): Promise<Subscription>;
  cancelSubscription(subscriptionId: string): Promise<void>;
  createCheckoutSession(params: CheckoutParams): Promise<{ url: string }>;
  reportUsage(params: UsageParams): Promise<void>;
  createConnectAccount(tenantId: string): Promise<ConnectAccount>;
  normalizeWebhookEvent(raw: unknown): NormalizedPaymentEvent;
}
```

### Billing Models

| Model | Stripe Mechanism |
|---|---|
| Flat monthly tiers | Product → Price (recurring monthly) |
| Per-seat | Price with `billing_scheme: per_unit`; quantity updated on membership changes |
| Usage-based | Stripe Billing Meters API; Inngest batch-reports `usage_events` to Stripe |
| Revenue share | Stripe Connect (Express) + `application_fee_amount` on each payment |

---

## Notifications Module

### Flow

```mermaid
sequenceDiagram
    participant Module as Any Module
    participant Notif as notifications/service.ts
    participant Inngest as Inngest
    participant DB as Neon Postgres
    participant Resend as Resend
    participant Ably as Ably (if installed)

    Module->>Inngest: emit event (e.g. edu.assignment.graded)
    Inngest->>Notif: notify(recipients, type, data)
    Notif->>DB: INSERT notifications[] for each recipient
    Notif->>Resend: sendEmail(template, brandingConfig)
    Notif->>Ably: publish to user:{userId}:notifications<br/>(badge increment)
```

Built-in email templates: `welcome.tsx`, `invite.tsx`, `trial-expiry.tsx`, `invoice.tsx`.

All templates receive branding config at send time — tenant logo and colors injected automatically.

---

## Audit Module

```mermaid
flowchart LR
    M1["edu-courses<br/>'course.published'"] --> Logger["audit/logger.ts<br/>log(params)"]
    M2["edu-assignments<br/>'assignment.graded'"] --> Logger
    M3["payments<br/>'subscription.cancelled'"] --> Logger
    M4["auth<br/>'member.invited'"] --> Logger
    M5["TelemetryProvider<br/>'telemetry:page.view'"] --> Logger

    Logger --> DB["INSERT audit_logs<br/>(append-only, never updated)"]
    DB --> Viewer["Tenant viewer<br/>/settings/audit"]
    DB --> Export["CSV export<br/>(P3 feature)"]
    DB --> Analytics["Admin analytics<br/>/tenants/{id}/analytics"]
```

Rules:
- Never update or delete audit log rows
- Partition by month at scale (Neon supports this natively)
- All events include: `actor_user_id`, `actor_ip`, `module_id`, `action`, `resource_type`, `resource_id`, `metadata`

**Module-gating (Quickito):** The `logAuditEvent` wrapper in `quickito/apps/web/lib/audit.ts` checks `tenant.activeModules.includes("audit")` before writing. Uninstalling the `audit` module for a tenant immediately stops all audit writes for that tenant at zero extra DB cost — `getTenantContext()` reads from request headers set by Edge middleware.

### Telemetry Events

Telemetry is a subclass of audit events — no separate table. Events use the `telemetry:` action prefix and are fired fire-and-forget (`void logAuditEvent(...)`).

| Action | Source | Metadata |
|---|---|---|
| `telemetry:page.view` | Browser (`TelemetryProvider`) | `{ path }` |
| `telemetry:page.duration` | Browser (`TelemetryProvider`) | `{ path, durationSeconds }` |
| `telemetry:feature.click` | Browser (`data-track` attribute) | `{ feature, path }` |
| `telemetry:page.courses` | `GET /api/edu/courses` | `{ path }` |
| `telemetry:course.view` | `GET /api/edu/courses/[id]` | `{ path }` |
| `telemetry:course.enroll` | `POST /api/edu/courses/[id]/enroll` | `{ path }` |
| `telemetry:lesson.complete` | `POST /api/edu/courses/[id]/lessons/[lessonId]/progress` | `{ path }` |
| `telemetry:page.people.students` | `GET /api/edu/people/students` | `{ path }` |
| `telemetry:page.people.teachers` | `GET /api/edu/people/teachers` | `{ path }` |
| `telemetry:page.people.classes` | `GET /api/edu/classes` | `{ path }` |
| `telemetry:file.upload` | `POST /api/files/upload` | `{ filename, sizeBytes }` |

Browser events are batched and sent via `navigator.sendBeacon("/api/telemetry")` after 1.5 s idle or when 10 events accumulate. Add `data-track="feature-name"` to any clickable element to instrument it automatically.

Admin analytics surface these events per tenant at `/tenants/{id}/analytics`.

---

## Usage Metering Module (`@nimasu/platform-metering`)

Records quantitative usage events per tenant for billing/capacity visibility.

### Schema

`meter_usage_events` (platform schema): `tenantId`, `moduleId`, `metric`, `value` (numeric), `metadata` (jsonb), `createdAt`. Indexed on `(tenantId, metric, createdAt)`.

### API

```typescript
// Fire-and-forget (use void at call site)
recordMetric(tenantId: string, event: MeterEvent): Promise<void>

// Rollup query — groups by metric + moduleId
getTenantUsage(tenantId: string, opts: { from: Date; to: Date; moduleId?: string }): Promise<UsageSummary[]>
```

### Auto-metering

`withApiGuard` (in `apps/web/lib/api-handler.ts`) fires one `api_call` metric per guarded request (moduleId = "api"). The `x-tenant-id` header set by middleware is the tenant identifier; no additional wiring needed in routes.

### Usage dashboard

`settings/usage` — factory_admin / tenant owner/admin only. Shows last-30-day rollup: total API calls, AI calls, token count, estimated AI cost (from `ai_usage_events`).

---

## API Guard (`withApiGuard`)

All `api/qk/*` and `api/ai/*` route handlers are wrapped in `apps/web/lib/api-handler.ts`:

```typescript
export const GET = withApiGuard(async (req) => { ... });
export const GET = withApiGuard(async (req, { params }) => { ... }, { rateLimitKey: "qk/item" });
```

Responsibilities:
1. **Hard timeout** (default 15 s → 504). Override with `opts.timeoutMs`.
2. **Error → status mapping** — `Unauthorized` → 401, `Forbidden` → 403, `Not found` → 404, else 500.
3. **Rate limiting** — fixed-window Upstash Redis (120 req/tenant/min). No-op when `DISABLE_REDIS=true`.
4. **Request context** — sets `AsyncLocalStorage` with IP + UA (from `x-forwarded-for` / `user-agent`) so `logAuditEvent` calls inside the handler automatically inherit them via `apps/web/lib/audit.ts`.
5. **Metering** — fire-and-forget `recordMetric(tenantId, { metric: "api_call" })` after the handler resolves.

