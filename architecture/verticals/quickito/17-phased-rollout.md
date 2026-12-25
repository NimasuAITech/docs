# Quickito Vertical — Phased Build Plan

Assumes platform core (P0) is complete, all platform modules are operational, and the Quickito Phase-0 masters (`qk_company_profile`, `qk_parties`, `qk_items`, `qk_warehouses`) are already in place — they ship with `qk-shared`.

Recipe for every phase (repeated below): schema in `quickito/src/db/src/schema/*.ts` + RLS, `ModuleManifest` + feature flag + permissions in `qk-shared`, web pages, mobile screens + `qk-api-client` hooks, migration, seed on demo tenant, green `pnpm typecheck` + `pnpm build`.

---

## Timeline Overview

```mermaid
gantt
    title Quickito Vertical Build Timeline
    dateFormat YYYY-MM-DD
    axisFormat Week %W

    section P1 — Enquiry & Quotation (3w)
    qk-enquiry              :qp1, 2026-09-15, 3w

    section P2 — Inventory (2w)
    qk-inventory            :qp2, after qp1, 2w

    section P3 — BoM & Process (2w)
    qk-bom                  :qp3, after qp2, 2w

    section P4 — Sales Orders (2w)
    qk-sales                :qp4, after qp3, 2w

    section P5 — Marketing + Polish (1w)
    quickito-marketing      :qp5, after qp4, 1w

    section P6 — Purchase (3w)
    qk-purchase             :qp6, after qp5, 3w

    section P7 — Billing & Dispatch (3w)
    qk-billing              :qp7, after qp6, 3w

    section P8 — GST / E-invoice (2w)
    qk-compliance           :qp8, after qp7, 2w

    section P9 — Production (3w)
    qk-production           :qp9, after qp8, 3w

    section P10 — Job Work (2w)
    qk-jobwork              :qp10, after qp9, 2w

    section P11 — Quality (2w)
    qk-quality              :qp11, after qp10, 2w

    section P12 — Machines (2w)
    qk-machines             :qp12, after qp11, 2w

    section P13 — Analytics (2w)
    qk-analytics            :qp13, after qp12, 2w
```

Embedded analytics ship with **every** module phase (each module owns its own `metrics.ts`). Phase 13 is the cross-module executive layer — it is **not** a prerequisite for per-module reporting.

Billing (P7) and GST/E-invoice (P8) are deliberately sequenced before production because they close the commercial cycle immediately after Sales Orders, delivering a complete invoicing-capable ERP at ~P8 without waiting for the production sub-system.

---

## Phase 1 — Enquiry & Quotation (`qk-enquiry`, flag `qk:enquiry`)

**Schema** (`quickito/src/db/src/schema/enquiry.ts` — already present):
- `qk_enquiries` (party, status pipeline `new → in_progress → quoted → won/lost`, `next_follow_up_at`)
- `qk_enquiry_items`
- `qk_quotations` (versioned, `valid_till`, subtotal / tax / grand total)
- `qk_quotation_items` (tax breakup per line, terms)
- `qk_followups` (note, due, done)

**Manifest** (`qk-shared`):
- Nav: `/dashboard/enquiries`, `/dashboard/quotations`, `/dashboard/followups`
- Feature flag: `qk:enquiry` (gates every route + API)
- Webhook events: `qk.enquiry.created`, `qk.enquiry.won`, `qk.quotation.sent`, `qk.quotation.accepted`

**Permissions** (`qk-shared/permissions.ts` — already present):
- `qk:enquiry:*`, `qk:followup:manage`, `qk:quotation:*` — sales owns; factory_admin full.

**Embedded analytics** (`metrics.ts`):
- Enquiry pipeline counts by status
- Quotation conversion rate (accepted / sent)
- Follow-up aging buckets (< 3d, 3–7d, > 7d overdue)
- Shown on the enquiry dashboard.

**Web** (`quickito/apps/web` via vertical sync):
- Enquiry list + status board (Kanban)
- Quotation builder (line items, tax, PDF-ready view)
- Follow-up reminder inbox
- Quotation **PDF export + share** via the platform document renderer (`@nimasu/ui` `DocumentPdfButton`)

**Mobile** (`quickito/apps/mobile` — see [20-mobile-app.md](20-mobile-app.md#phase-1--enquiry--quotation)):
- Enquiry list + quick-create
- Follow-up screen (today / overdue / upcoming)
- Quotation list + PDF share
- Hooks: `useEnquiries`, `useQuotation`, `useFollowups`

**DB ops**:
- `pnpm db:generate` → migration file
- `pnpm migrate`
- Seed sample enquiries + quotations on the `demo` tenant

**Milestone**: Sales rep can log an enquiry, add follow-ups, generate a quotation PDF, and mark it won — on web and mobile.

---

## Phase 2 — Inventory Management (`qk-inventory`, flag `qk:inventory`)

> Inventory comes **before** Sales/BoM because both depend on stock + item master.

**Schema**:
- `qk_stock_ledger` — movements: `in | out | adjust | transfer`
- `qk_stock_balances` — materialized current stock per (item, warehouse); trigger-maintained from `qk_stock_ledger`
- `qk_stock_batches` — optional lot/serial tracking
- `qk_movement_reasons` — configurable reason codes
- FK to Phase-0 `qk_items`, `qk_warehouses`

**Features**:
- Real-time stock visibility, stock statement report, movement report

**Web**: stock dashboard, item stock detail, movement log, adjustment form.
**Mobile**: stock lookup + adjustment (store_keeper); hooks `useStock`, `useStockMovements`, `useStockAdjust`.

**Permissions**: `qk:inventory:read | adjust | transfer` — store_keeper owns.

**Embedded analytics**: stock value, stock aging, fast/slow movers, below-reorder alerts — on the stock dashboard.

**DB ops**: migration + RLS; seed opening stock.

---

## Phase 3 — BoM & Process (`qk-bom`, flag `qk:bom`)

**Schema**:
- `qk_boms` — per finished item, versioned (`draft → published`)
- `qk_bom_components` — item + qty + scrap %
- `qk_processes` — routing steps
- `qk_process_steps` — ordered ops per process
- `qk_machines_ref` / `qk_tools` — **light** machine + tool setup here; full lifecycle deferred to `qk-machines` (Phase 12)

**Features**:
- Process-linked BoM with real-time cost roll-up from item master

**Web**: BoM tree editor, process/routing config, machine & tool setup.
**Mobile**: BoM viewer (read-heavy on mobile); hooks `useBoms`, `useProcesses`.

**Permissions**: `qk:bom:create | update | publish`, `qk:process:manage` — production_manager + factory_admin.

**Embedded analytics**: BoM cost roll-up, component count, cost variance — on the BoM dashboard.

**DB ops**: migration + RLS; seed a sample BoM for a demo finished good.

---

## Phase 4 — Sales Order Management (`qk-sales`, flag `qk:sales`)

**Schema**:
- `qk_sales_orders` — from quotation or direct, fulfillment stages (`draft → confirmed → in_production → ready → dispatched → closed`)
- `qk_so_items`
- `qk_so_fulfillments` — partial fulfillment tracking

**Features**:
- Convert-from-quotation flow (Phase 1 → here)
- Order tracking board (fulfillment stages)
- Customer management view (reads Phase-0 `qk_parties`)

**Web**: SO list + Kanban stages, SO detail, create-from-quotation. **SO / order-confirmation PDF export + share**.
**Mobile**: SO status board + detail; hook `useSalesOrders`. Order-confirmation PDF share.

**Permissions**: `qk:sales-order:read | create | update | fulfill`.

**Embedded analytics**: order value, fulfillment-stage distribution, on-time %, top customers — on the SO dashboard.

**DB ops**: migration + RLS; seed SOs (some converted from seeded quotations).

---

## Phase 5 — Marketing + Provisioning + Polish

**`/quickito-marketing`** public SPA in `apps/admin` (mirror `edu-marketing`):
- Manufacturing landing page (hero + module list + pricing)
- Self-serve trial form → `POST /api/tenants` provisioning a Quickito tenant with the `qk:*` core flags on (`qk:enquiry`, `qk:inventory`, `qk:bom`, `qk:sales`)
- Add `quickito-marketing` to `apps/admin/middleware.ts` public paths

**Docs**:
- Add Quickito to `docs/architecture/platform/10-adding-a-vertical.md` as the second worked example
- This `docs/architecture/verticals/quickito/` folder becomes the vertical overview

**Ops**: full `pnpm vertical:deploy quickito` dry-run.

---

## Later Phases (fully specified)

Same recipe for every remaining phase: schema + RLS, manifest + flag + permissions in `qk-shared`, web pages, mobile screens + `qk-api-client` hooks, migration, seed, green typecheck/build.

### Phase 6 — Purchase Management (`qk-purchase`, flag `qk:purchase`)

**Schema**:
- `qk_purchase_requests` — auto-drafted from low stock / BoM shortfall
- `qk_pr_items`
- `qk_purchase_orders` — supplier from Phase-0 parties, GST fields, seller from `qk_company_profile`
- `qk_po_items`
- `qk_po_approvals` — multi-level state machine (`draft → pending → approved | rejected`)
- `qk_grn` — goods receipt → **posts into `qk_stock_ledger`** (dependsOn `qk-inventory`)

**Features**:
- Auto-PR rule: scans `qk_stock_balances` vs reorder level and drafts PRs
- Approval workflow with notifications (`platform-notifications`)

**Web**: PR list, PO builder, approval inbox, GRN receipt. **PO PDF export + share** (seller block from company profile).
**Mobile**: approval inbox + PO status; hooks `usePurchaseOrders`, `usePurchaseRequests`.

**Permissions**: purchase owns PR/PO create; factory_admin / production_manager approve.

### Phase 7 — Billing & Dispatch (`qk-billing`, flag `qk:billing`)

> **Built and shipped (commit bcad573).** Closes the commercial cycle (Enquiry → Quotation → Sales Order → Invoice) without any production dependency. Delivers a complete invoicing-capable ERP immediately after P6.

**Schema**:
- `qk_invoices` — full GST breakup, seller from `qk_company_profile`, buyer from `qk_parties`; status `draft → finalised → cancelled`; **`irn`, `ackNo`, `ewayBillNo`, `ewayValidUpto` fields present but nullable** (populated by P8 compliance)
- `qk_invoice_items` — line items with HSN, UoM, rate, GST %
- `qk_deliveries` — delivery order linked to SO
- `qk_dispatches` — vehicle no., LR no., transport details
- `qk_delivery_notes` — dispatch document

**Features**:
- Invoice generation from SO or direct; tax computation (CGST/SGST vs IGST based on party state vs company GSTIN state)
- Delivery management and dispatch tracking
- Full billing document suite

**Web**: invoice generator (from SO / dispatch), invoice list + status, delivery + dispatch board, **invoice + delivery-note PDF export + share** (`@nimasu/ui` `DocumentPdfButton`).
**Mobile**: dispatch tracking + invoice PDF share; hooks `useInvoices`, `useDispatches`.

**Permissions** (add to `qk-shared/permissions.ts`):
- `qk:invoice:read | create | update | cancel` — sales / factory_admin generate invoices
- `qk:dispatch:read | create` — store_keeper dispatches

**Embedded analytics**: invoiced value, outstanding balance, dispatch count, top billed customers — on the billing dashboard.

**DB ops**: migration + RLS; seed sample invoices on demo tenant.

**Milestone**: Full commercial cycle works end-to-end — Enquiry → Quotation → Sales Order → Invoice PDF — without production dependency.

### Cross-cutting — Settings & Member Management (October 2026)

> **Built and shipped.** Added after P8. Not gated by a feature flag — applies to every tenant.

**Settings shell** — `/dashboard/settings/*` with tabs: General, Branding, Company Profile, Members, Audit Logs, Usage, Compliance. Each tab is described in [15-modules.md → Settings](15-modules.md#settings-always-on--cross-module).

**Member management**:
- `PATCH /api/qk/members/:membershipId` — role update (owner/admin); guards against self-demotion and orphaning the last owner.
- `POST /api/qk/members/invite` — invite by email; creates a membership for existing users or provisions a new user + credential.
- Members list now uses `DISTINCT ON (user_id)` to guard against duplicate membership rows.

---

### Phase 8 — GST / E-invoice / E-way-bill (`qk-compliance`, flag `qk:compliance`)

> **Built and shipped (commit 5201acd).** Depends on P7 (Billing). Populates the nullable IRN/ACK/e-way fields added in P7; no structural schema changes to existing billing tables.

- **New tables**: `qk_einvoice_log` (IRP audit trail — request/response jsonb, credentials scrubbed), `qk_gsp_credentials` (per-tenant AES-256-GCM encrypted credentials, sandbox/live mode)
- **IRP gateway seam**: `QK_COMPLIANCE_MODE=mock|sandbox|live` — mock runs in CI with a deterministic fake IRN; sandbox/live call NIC IRP (live SDK wiring stub is clearly marked for future completion)
- **Compliance functions**: `generateEinvoice` / `cancelEinvoice` / `generateEwayBill` — each writes back to `qk_invoices` + appends to `qk_einvoice_log` in one transaction
- **Credential management**: `saveGspCredentials` / `getGspCredentials` / `testGspCredentials` — passwords encrypted with AES-256-GCM; key from `QK_CREDENTIAL_ENCRYPTION_KEY` env var (falls back to dev-only zero key)
- **Permissions** added to `qk-shared`: `qk:compliance:generate-einvoice|generate-eway|cancel-einvoice|manage-credentials` — sales gets generate/cancel; factory_admin gets all four including manage-credentials
- **API routes** (`apps/web/app/api/qk/`): `POST invoices/[id]/generate-einvoice`, `POST invoices/[id]/generate-eway`, `POST invoices/[id]/cancel-einvoice`, `GET invoices/[id]/einvoice-log`, `GET/POST compliance/credentials`, `POST compliance/credentials/test`
- **Web pages**: `/dashboard/billing/invoices/[id]` (invoice detail + IRN badge + action buttons + einvoice log table) and `/dashboard/settings/compliance` (credential form + mode indicator)
- **Webhooks**: `qk.einvoice.irn_generated`, `qk.einvoice.irn_cancelled`, `qk.einvoice.eway_generated`

### Phase 9 — Production Planning & Scheduling (`qk-production`, flag `qk:production`)

**Schema**:
- `qk_production_orders` — from SO + BoM explosion
- `qk_po_operations` — routing from `qk_processes`
- `qk_shifts`, `qk_shift_assignments`
- `qk_capacity_plans`
- `qk_production_logs` — real-time output + downtime

**Features**:
- Resource planning (machine + labor capacity)
- Shift scheduling
- Real-time monitoring dashboard

**Web**: production planning board (Gantt-ish), shift scheduler, live monitoring dashboard.
**Mobile**: operator shift view + log production output (offline-friendly); hooks `useProductionOrders`, `useShifts`, `useProductionLogs`.

**Permissions**: production_manager plans/schedules; operator logs output.

### Phase 10 — Job Work (`qk-jobwork`, flag `qk:jobwork`)

**Schema**:
- `qk_job_work_orders` — out-work to sub-contractor party
- `qk_jw_materials` — issued material (supports **customer-supplied items** via ownership flag)
- `qk_jw_receipts` — finished goods back
- `qk_jw_ledger` — material accounting: issued vs consumed vs returned

**Web**: JW order list, material issue/receipt, FG monitoring.
**Mobile**: JW status + receipt entry; hooks `useJobWorkOrders`.

**Permissions**: store_keeper issues/receives; production_manager owns JW orders.

### Phase 11 — Quality Assurance (`qk-quality`, flag `qk:quality`)

**Schema**:
- `qk_qc_templates` — custom templates (parameters, spec min/max, method)
- `qk_qc_template_params`
- `qk_inspections` — multi-stage: incoming / in-process / final; links to GRN / production order / dispatch
- `qk_inspection_results`
- `qk_quality_records`

**Web**: template builder, inspection entry (stage-aware), quality record browser + **QC report PDF**.
**Mobile**: inspection entry on shop floor; hooks `useInspections`, `useQcTemplates`.

**Permissions**: quality_inspector owns inspections; factory_admin manages templates.

### Phase 12 — Machine Management (`qk-machines`, flag `qk:machines`)

**Schema**:
- Promote the light `qk_machines_ref` from Phase 3 to full `qk_machines` (asset details, purchase date, warranty, capacity)
- `qk_maintenance_plans` — preventive schedules
- `qk_maintenance_tasks`
- `qk_breakdowns` — breakdown log with downtime + resolution time
- `qk_machine_utilization` — derived from `qk_production_logs` (dependsOn `qk-production`)

**Features**:
- Preventive maintenance scheduling
- Breakdown logging + timely-resolution tracking
- Machine utilization from Phase-9 production logs
- **Breakdown notifications to management** via `platform-notifications` — auto-notify on breakdown log + escalate on overdue resolution

**Web**: machine registry, maintenance calendar, breakdown log + resolution board, utilization dashboard.
**Mobile**: log breakdown + acknowledge; hooks `useMachines`, `useBreakdowns`.

**Permissions**: production_manager / factory_admin manage; operator logs breakdowns.

### Phase 13 — Analytics & Reporting (`qk-analytics`, flag `qk:analytics`)

- **No new transactional tables** — reads across all module tables.
- Optional:
  - `qk_report_definitions` — saved / custom report configs
  - `qk_report_schedules` — emailed / notified reports
- Aggregates the per-module `metrics.ts` KPIs into an **executive dashboard**:
  - Sales funnel (enquiry → quotation → SO)
  - Revenue / billing
  - Stock value & aging
  - Production throughput & OEE
  - Purchase spend
  - Quality reject rate
  - Machine downtime
- Cross-module — depends on the modules it reports on (`dependsOn` in the manifest, gracefully degrades if a module is uninstalled).

**Web**: executive dashboard, report builder, scheduled reports. **All reports exportable to PDF (shared renderer) + CSV**.
**Mobile**: KPI summary cards; hooks `useAnalytics`, `useReports`.

**Permissions**: `qk:report:view-all` (factory_admin, production_manager), `qk:report:view-own` scoped views for sales / purchase, `qk:report:export`.

> Note: this is the **cross-module** tier. **Embedded** per-module analytics ship with each module's own phase (Phases 1–12), so reporting is available incrementally — not gated on Phase 13.

---

## Known Ops Notes

### Migration Journal Drift (repaired October 2026)

Migrations `0007`–`0012` were hand-authored SQL files applied manually outside Drizzle's tracking system. As a result, `_journal.json` only tracked entries `0000`–`0006`; `drizzle-orm`'s migrate runner silently skipped the 7 orphaned files on fresh provisioning. The journal has been repaired (entries `0007`–`0014` added) so `pnpm vertical:migrate quickito` now applies all 15 migrations (indices 0–14) cleanly.

- `0013_memberships_unique.sql` — adds `UNIQUE(tenant_id, user_id)` to `memberships`, applied with `CONCURRENTLY` (zero lock time).
- `0014_tenant_modules_unique.sql` — adds `UNIQUE(tenant_id, module_id)` to `tenant_modules`, applied with `CONCURRENTLY` (zero lock time).

**Collision note:** Two files share the `0007_` prefix (`0007_p3p4p6_tables.sql` and `0007_enable_rls_purchase.sql`). Both are tracked in the journal (as idx 7 and idx 8 respectively, with `0007_p3p4p6_tables` first since RLS depends on the tables). Do not renumber them — the files have already been applied on all existing environments.

**Going forward:** `drizzle-kit generate` updates the journal automatically. Only manually written SQL migrations need manual journal entries. Always check that `_journal.json` has an entry matching the new filename before merging a hand-authored migration.

---

## Effort Summary

| Phase | Scope | Effort | Cumulative |
|---|---:|---:|---:|
| P1 | Enquiry & Quotation | ~45h | 45h |
| P2 | Inventory | ~30h | 75h |
| P3 | BoM & Process | ~30h | 105h |
| P4 | Sales Orders | ~30h | 135h |
| P5 | Marketing + Polish | ~15h | 150h |
| P6 | Purchase (PR / PO / GRN / Approvals) | ~45h | 195h |
| P7 | Billing & Dispatch | ~40h | 235h |
| P8 | GST / E-invoice / E-way-bill | ~30h | 265h |
| P9 | Production Planning | ~45h | 310h |
| P10 | Job Work | ~25h | 335h |
| P11 | Quality Assurance | ~30h | 365h |
| P12 | Machine Management | ~30h | 395h |
| P13 | Analytics & Reporting | ~30h | 425h |
| **Total** | | **~425h** | |

At 20h/week with AI assistance (~30–40% velocity boost on boilerplate): **~16–18 weeks of active development** for the full vertical. Phase 5 is a natural GA / paying-customer milestone (~150h in, four modules live).

---

## Milestones

| After | You can demo |
|---|---|
| **P1** | Sales rep logs enquiry → generates quotation PDF → marks won. Mobile follow-ups. |
| **P4** | Full order-to-cash **light**: enquiry → quotation → SO → PDF confirmation, with stock + BoM behind it. |
| **P5** | Public trial signup at `/quickito-marketing` provisions a new tenant with `qk:*` flags on. |
| **P6** | Complete procurement cycle: indent → PO → approval → GRN → stock posted. |
| **P7** | Invoice + delivery note PDFs — complete commercial cycle without production dependency. |
| **P8** | Real GST IRN + signed QR on invoices (sandbox first). E-way bill generation. |
| **P9** | Order flows into production planning; operators log output from mobile. |
| **P13** | One executive dashboard covering the whole factory. |

