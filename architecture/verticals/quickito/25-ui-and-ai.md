# Quickito — UI/UX Redesign & AI Assistance

> **Status: implemented (phased rollout).** This document describes the app-shell design, light/dark branding system, responsive/mobile requirements, the AI "context" panel, and the universal AI document & stock extractor. AI features are gated by the `ai-gateway` tenant module and degrade gracefully when no model endpoint is configured (see [Pluggable AI provider](#pluggable-ai-provider)).

## Context

Phases 1–6 are functional (see [Module Capabilities](15-modules.md)), but the UI is a plain card/table look that doesn't match the target product design. This effort delivers a cohesive, modern manufacturing-ERP shell and rolls it across every module, adds an AI "context" panel to record pages, and introduces a universal **AI document extractor** that reads a customer/supplier document and pre-fills a create form **for user review** (never auto-saves). The AI layer is designed to run against a **self-hosted model on the operator's own machine**, not a fixed cloud vendor.

Delivered in 4 independently-committable stages: (1) shell, (2) Sales-Inquiry reference + reusable primitives + extraction engine, (3) roll to all modules, (4) AI-panel polish + extractor in remaining flows.

---

## Design language

The target is an **industrial-futurist green** aesthetic (reference design supplied by the product owner). Tokens are applied in `apps/web/app/globals.css` (HSL CSS variables consumed by the shared Tailwind preset) and the Manrope typeface is loaded in `apps/web/app/layout.tsx`.

**Palette (reference → token):**
- Brand green `#08775b` → `--primary` / `--ring` (`162 88% 25%`); gradient `#0ca77d → #075e49` via `.bg-brand-gradient`.
- App background `#edf3f0` → `--background` (`156 17% 94%`); surfaces white `--card`.
- Ink `#101a17` → `--foreground`; muted `#687873` → `--muted-foreground`; hairline borders `--border` (`156 24% 88%`).
- Dark-green sidebar `#10231d` → `--sidebar` (`162 38% 10%`) with a green active state (`--sidebar-active`).
- Status colors: success green, info blue `#2866c7`, warning amber `#a85b0b`, danger red `#b53b3b`.

**Type & feel:** Manrope (400–800) for UI, IBM Plex Mono for `kbd`/codes. Soft shadows + subtle glassmorphism (backdrop-blur on bars/cards), rounded corners (`--radius` 0.625rem), uppercase micro-labels (eyebrows, section headers, table headers). A dark mode mirrors the palette.

The reference CSS (full component spec: KPI cards, data table, board, timeline, AI context drawer, command palette, stepped create panel, success state) is the visual contract these components implement using `@nimasu/ui` primitives + the tokens above. No new color system beyond these tokens.

### App shell

```
┌──────────────────────────────────────────────────────────────────────┐
│ BRAND BAR:  [Q] Quickito  [MANUFACTURING]  ›  breadcrumb      ⌘K search   Plant ▾   ? │
├───────────────┬──────────────────────────────────────┬───────────────┤
│ SIDEBAR       │  MAIN                                  │  AI CONTEXT    │
│ (grouped)     │  PageHeader (eyebrow · title · actions)│  PANEL         │
│ COMMERCIAL    │  KPI stat row                          │  (record pages │
│  Inquiries    │  Card: [Table|Board|Timeline] + filters│   only; docks  │
│  Quotations   │  DataTable (paginated)                 │   right on xl, │
│  Sales orders │                                        │   Sheet on     │
│ ENGINEERING   │                                        │   mobile)      │
│ PRODUCTION    │                                        │                │
│ OPS & INTEL   │                                        │                │
└───────────────┴──────────────────────────────────────┴───────────────┘
```

- **Brand bar** (`components/dashboard/brand-bar.tsx`) — replaces the current header: logo + "MANUFACTURING" pill + inline breadcrumb, a global **⌘K command palette**, a **plant/tenant switcher**, help, theme toggle, notifications, user menu.
- **Grouped sidebar** — nav items bucketed into category sections (**COMMERCIAL / ENGINEERING & SUPPLY / PRODUCTION & CONTROL / OPERATIONS & INTELLIGENCE**). Since the platform `NavItem` type has no section field (and is an external package), grouping is defined in a quickito-owned map `NAV_GROUPS` in `apps/web/lib/active-vertical.ts` (navId → {section, order}) consumed by `groupNavItems()`. Keeps collapse (cookie) + mobile drawer + read-only pills.
- **Command palette** (`command-palette.tsx`) — `@nimasu/ui` Command family, global ⌘K/Ctrl+K, routes to nav destinations.
- **Plant switcher** (`plant-switcher.tsx`) — display-only tenant/plant selector (cookie `active_plant`) this pass.
- **AI context panel** (`ai-context-panel.tsx`) — docked on record/detail pages (see [AI context panel](#ai-context-panel)).

### Page & record patterns

- **List pages**: `PageHeader` (eyebrow + title + subtitle + More / `+` primary CTA) → KPI `StatCard` row → a Card with **Table / Board / Timeline** `ViewTabs` + filter/status/date-range → a paginated `DataTable`. Board reuses existing kanban views; Timeline (`TimelineGrid`) is rendered when the tenant's `has_timelines` feature flag is enabled.
- **Create forms**: **stepped wizards** (`DocWizard` / side-over `Sheet`) with a numbered `Stepper` across Inquiries, Quotations, Sales Orders, BoM, Purchase Requests, Purchase Orders, and GRNs, plus an embedded **AI Import** affordance when `ai-gateway` is enabled.
- **Detail pages**: standard content + the docked AI context panel.

### Reusable primitives (new, repo-owned)

`@nimasu/ui` has no Sheet or Table and cannot be edited (external). New primitives live in **`src/modules/qk-shared/src/ui/`** (qk-shared is a dep of every module and is transpiled; modules must never import from `apps/web`):

`Sheet`, `Stepper`, `DataTable`, `PageHeader`, `ViewTabs`, `AIContextPanel`, `AiImportButton`, plus helpers `statusBadge`, `moneyInr`, `dateShort`, and a `RecordDetailShell`.

---

## Responsive / mobile-first requirement

**Every screen must be usable on a phone.** This is a hard acceptance criterion, verified at mobile breakpoints during each stage.

- **Brand bar** collapses: breadcrumb hides, ⌘K becomes an icon, plant switcher + user menu condense; a hamburger opens the sidebar drawer.
- **Sidebar** is an off-canvas drawer below `md` (existing `MobileNavProvider` pattern), full sidebar on `md+`.
- **KPI row** reflows 1-col (mobile) → 2-col (sm) → 4-col (lg).
- **DataTable** is horizontally scrollable within its card on small screens; primary columns stay visible, secondary columns scroll.
- **Stepped slide-over** goes full-width on mobile; the stepper becomes a compact progress indicator.
- **AI context panel** docks to the right only on `xl`; on smaller screens it opens as a bottom/side `Sheet` triggered from the record page.
- Tap targets ≥ 40px; no hover-only affordances.

Tailwind breakpoints already drive the existing shell (`md:`, `sm:`, `xl:`); the redesign keeps mobile-first class ordering.

---

## AI assistance

Two AI surfaces, both built on one **pluggable provider** so the model can be self-hosted.

### Pluggable AI provider

The platform ships `@nimasu/platform-ai-gateway` (`chat(tenantId, messages, {model, moduleId})`, text-only), which wraps a LiteLLM proxy via `LITELLM_BASE_URL` / `LITELLM_API_KEY`. The user intends to **host a standalone model on their own laptop**, so the AI layer is written behind a thin **provider seam** rather than calling the gateway directly:

- A single internal helper (`callModel(messages, opts)`) chooses a backend by env:
  - **`local`** — point `LITELLM_BASE_URL` (or a dedicated `QK_AI_BASE_URL`) at a local OpenAI-compatible server (e.g. Ollama / LM Studio / llama.cpp / vLLM, all of which expose `/v1/chat/completions`). No code change needed beyond the base URL + model id.
  - **`gateway`** — delegate to `@nimasu/platform-ai-gateway` `chat()` (cost tracking + rate limiting) when platform infra is available.
  - **`off`** — no model configured → return a **placeholder** result flagged `aiAvailable:false`.
- The provider is **text-only** for now (matches both the gateway and typical local servers). Vision/OCR for scanned docs is deferred.
- **Graceful degradation is mandatory:** when no model is reachable, AI surfaces render their non-AI content (computed signals, empty extraction) with a muted "AI unavailable — configure a model endpoint" note. Nothing crashes if the model env is unset. (`@nimasu/config` validates `LITELLM_*` lazily, so AI routes gate on `process.env` and wrap the call in try/catch.)
- **Placeholders where not wired:** until a model endpoint is configured, the context panel shows computed signals + a placeholder summary, and the extractor returns the field schema with empty values for manual entry. These are intentional placeholders, not stubs to be forgotten.

Config (illustrative env):
```
QK_AI_MODE=local|gateway|off         # default: off if no endpoint
QK_AI_BASE_URL=http://localhost:11434/v1   # local OpenAI-compatible server
QK_AI_MODEL=llama3.1:8b-instruct     # or any local model id
```

### AI context panel & workspace insights

- **Connected signals** — rule-based, computed from existing module data (e.g. *material readiness* from stock balances, *capacity impact* from process/resource load). These always render, model or not.
- **Context intelligence & Apply recommendation** — a model-generated summary + confidence + recommended action via `POST /api/ai/context` (`noTimeout: true`). Clicking **Apply recommendation** navigates directly to the next stage's pre-filled wizard (e.g. accepted quotation → Sales Order, inquiry → Quotation, SO → Delivery/Invoice, PO → GRN) using validated record UUIDs.
- **Async workspace insights (`AIInsightBanner`)** — non-blocking banner on all main list pages and the **Home** dashboard via `POST /api/ai/insight`. On Home, insights are tailored to the signed-in user's role with up to 3 clickable action cards.
- **Per-tenant AI configuration** — configurable under **Settings → AI Gateway** (`/dashboard/settings/ai`, visible when `ai-gateway` is enabled) with Endpoint URL, Model name, and password-viewable API key. Default mode is `gateway`.

### Universal AI document extractor

**Goal:** drop in a customer/supplier document → AI reads it → the target create form is **pre-filled for user review** → the user confirms before saving. Covers Sales Inquiry, Quotation, Purchase Order, Work Order, Product list, and Bill of Materials.

**Supported inputs (this pass):** text-based **PDF**, **Excel/CSV**, **DOCX**. **Scanned images/photos are deferred** (no vision model) — the extractor surfaces a clear "scanned/image document not supported yet" message.

**Two surfaces, one engine:**
1. **In-form AI Import** — an `AiImportButton` inside each create slide-over: upload → fields fill in → **AI-filled fields are highlighted and fully editable** for review.
2. **Dedicated import wizard** — a per-module `dashboard/<module>/import` page that shows extracted fields for review, then creates the record.

**Engine (server, `apps/web/app/api/ai/extract`):**
1. Accept the uploaded file; detect type.
2. Extract plain text — `unpdf` (PDF), `xlsx` (Excel/CSV), `mammoth` (DOCX); image/scanned PDFs → deferred warning.
3. Look up the **extraction schema** for the doc type (field list + types) from a registry in `src/modules/qk-shared/src/ai/extraction-schemas.ts`.
4. Build a strict-JSON extraction prompt and call `callModel` (text-only).
5. Defensively parse the response (strip fences, `JSON.parse`, validate against the schema, keep partials, never throw) → return `{fields, confidence, warnings, aiAvailable}`.
6. **Never auto-saves** — returns a candidate the UI maps onto form fields for user confirmation.

**Doc-type coverage & caveats (as built):**
- `sales_inquiry` → in-form AI Import (stepped create slide-over) **and** a dedicated wizard at `/dashboard/enquiries/import`; saves to `/api/qk/enquiries`.
- `quotation` → import wizard at `/dashboard/quotations/import` → saves to `/api/qk/quotations` (customer assigned on the record afterward, since AI can't resolve a tenant party id from a name reliably).
- `purchase_order` → import wizard at `/dashboard/purchase/orders/import` → saves to `/api/qk/purchase/orders` (supplier assigned on the record afterward).
- `bom` → **review-only** wizard at `/dashboard/bom/import` — creating a BoM needs real item ids for the finished good + every component, which free-text extraction can't resolve; reviewed output is exportable, then entered in the BoM builder.
- `product_list` / stock import → `StockImportSheet`, `/dashboard/inventory/import`, and `/api/qk/inventory/import` — supports TXT, DOC/DOCX, CSV, and Excel (`.xlsx`/`.xls`) with optional AI Gateway extraction to create inventory items directly.
- `work_order` → **review-only** at `/dashboard/work-orders/import` — no work-order backend yet (future production phase).

Every list page with a saveable import exposes an **Import** button beside **New**. All create routes are unchanged; wizards only POST existing payloads.

---

## Constraints honoured

- No edits to external packages (`@nimasu/types`, `@nimasu/ui`, `@nimasu/platform-*`, `@nimasu/config`).
- Module data/query/API layers unchanged — create Sheets reuse existing routes.
- `transpilePackages` in `apps/web/next.config.mjs` extended to include `qk-bom`, `qk-sales`, `qk-purchase` (required once new JSX is added to those modules' `ui/`).
- AI is text-only and pluggable; everything degrades gracefully with no model configured.

---

## Security & Observability Layer (Stages B–D)

Added after the UI/AI work; described in the platform docs at `07-platform-modules.md`.

### Stage B — API Guard (`withApiGuard`)

All `api/qk/*` and `api/ai/*` route handlers are wrapped with `withApiGuard` from `apps/web/lib/api-handler.ts`:
- **Hard 15 s timeout** → 504 (`API_TIMEOUT_MS`). Override per-route with `opts.timeoutMs`.
- **Unified error mapping** — `Unauthorized` → 401, `Forbidden*` → 403, `Not found*` → 404, everything else → 500. No more per-route try/catch boilerplate.
- **Optional rate limiting** — fixed-window via Upstash Redis (`opts.rateLimitKey`, 120 req/tenant/min default). No-op when `DISABLE_REDIS=true`.

### Stage C — Per-tenant metering

- New `meter_usage_events` table (platform schema, `@nimasu/db-core`).
- New `@nimasu/platform-metering` package: `recordMetric(tenantId, event)` + `getTenantUsage(tenantId, opts)`.
- `withApiGuard` fire-and-forgets one `api_call` metric per guarded request.
- Usage dashboard at `settings/usage` (factory_admin / tenant owner/admin only) showing API calls, AI calls, token count, and estimated cost for the last 30 days.

### Stage D — Audit enrichment & telemetry

- `apps/web/lib/request-context.ts`: `AsyncLocalStorage`-based `runWithRequestContext` / `getRequestContext`.
- `withApiGuard` sets request IP (`x-forwarded-for`) and UA in context before calling the handler.
- `apps/web/lib/audit.ts`: thin wrapper over `@nimasu/platform-audit`'s `logAuditEvent` that auto-merges IP/UA from context. All routes import from `@/lib/audit`.
- `getAuditLogs` extended with `AuditLogFilters` (moduleId, action keyword, from/to date range).
- Audit settings page upgraded: filter bar (module + keyword + date range), pagination, human-readable action labels, IP column.
- `data-track` attributes added to primary CTAs: New inquiry/quotation/BOM/PO/PR/SO, Import buttons, AI Apply recommendation, status-change transitions. Delegated click handler in `TelemetryProvider` captures `telemetry:feature.click` events.

## Docs in this section
- [10 · Overview](10-overview.md)
- [15 · Module Capabilities](15-modules.md)
- [17 · Phased Rollout](17-phased-rollout.md)
- [20 · Mobile App](20-mobile-app.md)
- [25 · UI/UX & AI](25-ui-and-ai.md) — this document

