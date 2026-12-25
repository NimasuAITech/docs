# Quickito — Module Capabilities

This page documents each **shipped** Quickito module (Phases 1–8) with an overview and its concrete functional capabilities, as implemented in `quickito/src/modules/*`. It is the functional companion to the [Overview](10-overview.md) and the [Phased Rollout](17-phased-rollout.md) build plan. Capabilities below are verified against the module source (manifests, exported query/mutation functions, and API routes) rather than the aspirational rollout spec.

> Status legend: **Live** = built, typechecks, seeded on the demo tenant. Phases 9–13 (production, jobwork, quality, machines, analytics) are specced in the rollout doc. Phase numbers changed in October 2026: old P10/P11 (Billing/GST) are now P7/P8; old P7–P9 (Production/Jobwork/Quality) are now P9–P11.

Every module follows the same contract:
- One Postgres schema (`quickito`) with row-level security enforced via `withTenant` (`@nimasu/qk-db`).
- Permissions resolved centrally through `can(user, action)` in `qk-shared/permissions.ts` — modules never declare their own.
- Web routes under `apps/web/app/api/qk/*` serve both the web UI and the mobile `@nimasu/qk-api-client` hooks (one REST contract).
- Each module ships embedded analytics (`get*Metrics`) surfaced on its dashboard.
- Every mutation writes a `logAuditEvent` and may emit the webhook events listed per module.

---

## Phase 0 — Masters (`qk-shared`, always on)

Shared master data every module reads. Not a feature flag — ships with the vertical.

- **Company profile** (`qk_company_profile`) — seller block for all documents (legal/trade name, GSTIN, address, bank details).
- **Parties** (`qk_parties`) — customers + suppliers in one master (`kind: customer | supplier | both`), with GST state code driving CGST/SGST vs IGST on documents.
- **Items** (`qk_items`) — the product/material master (code, name, type `raw_material|wip|finished_good|consumable`, UoM, HSN, GST rate, standard cost, selling price, reorder level). Consumed by inventory, BoM, sales, and purchase.
- **Warehouses** (`qk_warehouses`) — stock locations, one default per tenant.
- **UoM** (`qk_uom`) — unit-of-measure master.

---

## Phase 1 — Enquiry & Quotation (`qk-enquiry`, flag `qk:enquiry`) · **Live**

**Overview.** The commercial front door: capture incoming customer demand, qualify it, log follow-ups, and issue versioned quotations — on web and mobile.

**Navigation:** Enquiries · Quotations · Follow-ups (role: `sales`).

**Capabilities**
- **Enquiry pipeline** — create/list/update enquiries with a status pipeline (`new → in_progress → quoted → won/lost`) and a `next_follow_up_at` date. (`createEnquiry`, `updateEnquiry`, `listEnquiries`, `getEnquiry`)
- **Follow-up management** — add dated follow-up notes, mark them done, and pull an open/overdue follow-up inbox. (`addFollowup`, `completeFollowup`, `listOpenFollowups`)
- **Quotations** — versioned quotations with per-line tax breakup, validity, subtotal/tax/grand-total; status transitions (`draft → sent → accepted/rejected`). (`createQuotation`, `updateQuotationStatus`, `getQuotation`, `listQuotations`)
- **Quotation PDF** — export/print a tax-ready quotation via the shared document renderer.
- **Embedded analytics** — enquiry pipeline counts by status, quotation conversion rate, follow-up aging buckets. (`getEnquiryMetrics`)
- **Webhooks:** `qk.enquiry.created`, `qk.enquiry.status_changed`, `qk.quotation.created`, `qk.quotation.sent`.
- **Tables:** `qk_enquiries`, `qk_enquiry_items`, `qk_followups`, `qk_quotations`, `qk_quotation_items`.

---

## Phase 2 — Inventory (`qk-inventory`, flag `qk:inventory`) · **Live**

**Overview.** Real-time stock across warehouses backed by an immutable ledger; the single write-path that every goods movement (including GRN from purchase) posts into.

**Navigation:** Stock · Movements (role: `store_keeper`).

**Capabilities**
- **Immutable stock ledger** — every movement (`in | out | adjust | transfer`) is a signed ledger row; current balances per (item, warehouse) are trigger-maintained in `qk_stock_balances`. (`postMovement`)
- **Adjustments & transfers** — one-sided stock adjustments and two-sided inter-warehouse transfers in a single transaction. (`adjustStock`, `transferStock`)
- **Stock visibility** — current balances with below-reorder flags, per-item stock detail with recent movements, and a full movement log. (`listStockBalances`, `getItemStock`, `listMovements`)
- **Reason codes** — configurable movement reason master with a default set seeded per tenant (OPENING, GRN, ISSUE, COUNT, SCRAP, TRANSFER). (`listMovementReasons`, `ensureDefaultReasons`)
- **Embedded analytics** — stock value (Σ qty × standard cost), below-reorder count, SKUs in stock, top movers (30-day). (`getInventoryMetrics`)
- **Webhooks:** `qk.stock.posted`, `qk.stock.adjusted`, `qk.stock.transferred`, `qk.stock.below_reorder`.
- **Tables:** `qk_stock_ledger`, `qk_stock_balances`, `qk_stock_batches`, `qk_movement_reasons`.

---

## Phase 3 — BoM & Process (`qk-bom`, flag `qk:bom`) · **Live**

**Overview.** Versioned bills of materials with routing/process steps and a light machine/tool registry, plus live cost roll-up from the item master.

**Navigation:** BoM · Processes · Machines & Tools (role: `production_manager`).

**Capabilities**
- **Versioned BoMs** — per finished good, with components (item + qty + scrap %), a `draft → published` lifecycle, and cost roll-up computed from item standard costs. (`createBom`, `updateBom`, `publishBom`, `getBom`, `listBoms`, `computeLineCost`)
- **Processes & routing** — ordered process steps / operations attachable to a BoM. (`createProcess`, `updateProcess`, `listProcesses`, `getProcess`)
- **Machines & tools (light)** — a lightweight machine/tool reference registry (full asset lifecycle is deferred to Phase 12 `qk-machines`). (`createMachineRef`, `createTool`, `listMachines`, `listTools`)
- **Pickers** — finished-good, process, and machine option lists for forms. (`listFinishedGoodOptions`, `listProcessOptions`, `listMachineOptions`)
- **Embedded analytics** — BoM cost roll-up, component count, cost variance. (`getBomMetrics`)
- **Webhooks:** `qk.bom.created`, `qk.bom.published`, `qk.process.created`.
- **Tables:** `qk_boms`, `qk_bom_components`, `qk_processes`, `qk_process_steps`, `qk_machines_ref`, `qk_tools`.

---

## Phase 4 — Sales Orders (`qk-sales`, flag `qk:sales`) · **Live**

**Overview.** Convert quotations (or create direct orders) and track fulfillment from confirmation through dispatch, with partial-fulfillment accounting.

**Navigation:** Sales Orders (role: `sales`).

**Capabilities**
- **Order creation** — direct sales orders or **convert-from-quotation** (copies lines, marks the quotation accepted, guards against double-conversion). (`createSalesOrder`, `createSalesOrderFromQuotation`, `listConvertibleQuotations`)
- **Fulfillment pipeline** — status state machine `draft → confirmed → in_production → ready → dispatched → closed` (plus `cancelled`), with validated forward transitions. (`updateSalesOrderStatus`)
- **Partial fulfillment** — record fulfillment events per line with a running fulfilled-qty that can't exceed ordered qty. (`recordFulfillment`)
- **Order-confirmation PDF** — export/print via the shared document renderer.
- **Embedded analytics** — total order value, open orders, fulfillment-stage distribution, top customers. (`getSalesMetrics`)
- **Webhooks:** `qk.sales_order.created`, `qk.sales_order.status_changed`, `qk.sales_order.fulfilled`.
- **Tables:** `qk_sales_orders`, `qk_so_items`, `qk_so_fulfillments`.

---

## Phase 5 — Self-serve Trial + Marketing · **Live**

**Overview.** The acquisition surface: a public marketing landing page and a self-serve trial signup that provisions a fully-configured Quickito tenant.

**Capabilities**
- **Marketing landing** (`apps/web/app/(marketing)/page.tsx`) — hero, role grid, module grid (Live vs roadmap), pricing tiers, CTAs.
- **Self-serve provisioning** (`POST /api/tenants`) — from company name + email + password: creates the tenant, installs the core modules, enables the trial feature flags (`qk:enquiry`, `qk:inventory`, `qk:bom`, `qk:sales`, `qk:purchase`), seeds a minimal company profile + default warehouse, and creates the owner user (login-compatible hash) as `factory_admin`. Returns a tenant-scoped sign-in URL.

---

## Phase 6 — Purchase (`qk-purchase`, flag `qk:purchase`) · **Live**

**Overview.** Procurement from indent to goods receipt: purchase requests (manual or auto-drafted from low stock), POs with a multi-level approval state machine, and GRNs that post straight into the stock ledger. Depends on `qk-inventory`.

**Navigation:** Purchase Requests · Purchase Orders · PO Approvals · Goods Receipt (role: `purchase`).

**Capabilities**
- **Purchase requests** — create/submit indents; **auto-draft a PR from reorder shortfalls** by scanning stock balances vs each item's reorder level. (`createPurchaseRequest`, `submitPurchaseRequest`, `autoDraftReorderPr`)
- **Purchase orders** — direct POs or **raise-from-PR** (marks the PR ordered); server-computed totals with tax. (`createPurchaseOrder`, `createPurchaseOrderFromRequest`)
- **Approval state machine** — `draft → pending → approved | rejected`, with a full approval event audit and re-submit-after-reject. (`submitPurchaseOrder`, `decidePurchaseOrder`)
- **Goods receipt (GRN)** — receive against an approved PO, roll received-qty onto PO lines, reconcile PO status to partially/fully received, and **post each received line into the stock ledger** via inventory's `postMovement`. (`createGrn`, `listReceivablePurchaseOrders`, `listGrns`)
- **PO PDF** — export/print the purchase order (seller = us, from company profile; buyer block = supplier).
- **Embedded analytics** — open PR count, value & count awaiting approval, PO value by status, top suppliers. (`getPurchaseMetrics`)
- **Webhooks:** `qk.purchase_request.created`, `qk.purchase_order.created/submitted/approved/rejected`, `qk.grn.received`.
- **Tables:** `qk_purchase_requests`, `qk_pr_items`, `qk_purchase_orders`, `qk_po_items`, `qk_po_approvals`, `qk_grn`, `qk_grn_items`.

---

## Phase 7 — Billing & Dispatch (`qk-billing`, flag `qk:billing`) · **Live**

**Overview.** Closes the commercial cycle started in Phase 1: generate invoices from sales orders (or standalone), split GST into CGST/SGST (intra-state) or IGST (inter-state), track deliveries, log dispatches with vehicle/LR details, and issue delivery notes. IRN/ACK/e-way fields are present but nullable — Phase 8 (`qk-compliance`) populates them. Depends on `qk-sales`.

**Navigation:** Invoices (role: `sales`) · Deliveries · Dispatches (role: `store_keeper`).

**Capabilities**
- **Invoice generation** — create invoices from a confirmed/ready/dispatched SO (SO-picker + prefill) or standalone; server-side CGST/SGST vs IGST split based on `interState` flag; status lifecycle `draft → finalised → cancelled`. (`createInvoice`, `prefillInvoiceFromSo`, `updateInvoiceStatus`, `listBillableSalesOrders`)
- **Invoice list** — paginated list with 4 KPI stat tiles (invoiced value, outstanding, drafts, dispatches) and outstanding-balance column. (`listInvoices`, `getInvoice`)
- **Deliveries** — delivery orders linked to SO + invoice; status `pending → dispatched → delivered`. (`createDelivery`, `updateDeliveryStatus`, `listDeliveries`)
- **Dispatches** — vehicle no., LR no., transporter; creating a dispatch auto-advances the linked delivery to `dispatched`. (`createDispatch`, `listDispatches`)
- **Delivery notes** — printed dispatch document linking dispatch / delivery / invoice. (`createDeliveryNote`)
- **P8 stub fields** — `irn`, `ackNo`, `ackDate`, `ewayBillNo`, `ewayValidUpto` are nullable on `qk_invoices`; populated by Phase 8 `qk-compliance` without schema changes.
- **Embedded analytics** — invoiced value, outstanding balance, draft count, dispatch count, top billed customers. (`getBillingMetrics`)
- **Webhooks:** `qk.invoice.created`, `qk.invoice.finalised`, `qk.invoice.cancelled`, `qk.dispatch.created`, `qk.delivery.dispatched`.
- **Tables:** `qk_invoices`, `qk_invoice_items`, `qk_deliveries`, `qk_dispatches`, `qk_delivery_notes`.

---

## Phase 8 — GST / E-invoice (`qk-compliance`, flag `qk:compliance`) · **Live**

**Overview.** Populates the nullable IRN/ACK/e-way fields modeled in Phase 7 without any schema changes to existing tables. All IRP calls are gated behind `QK_COMPLIANCE_MODE=mock|sandbox|live`, so the feature runs in CI (mock), can be tested against NIC sandbox, and eventually connected to the live IRP. Depends on `qk-billing`.

**Navigation:** Settings → E-invoice / GSP tab (role: `factory_admin`). Compliance action buttons surface on the invoice detail page.

**Capabilities**
- **IRP gateway seam** — `QK_COMPLIANCE_MODE` env var controls routing: `mock` (deterministic fake IRN, no network), `sandbox` (NIC sandbox IRP), `live` (real NIC IRP). Stubs for actual NIC/GSP SDK calls are clearly marked for future wiring. (`generateEinvoice`, `cancelEinvoice`, `generateEwayBill`)
- **IRN generation** — builds a GST invoice JSON payload from the finalised invoice + item lines + company GSTIN; calls IRP; writes `irn`, `ackNo`, `ackDate` back onto `qk_invoices` in the same transaction as the log insert. Enforces: only `finalised` invoices, no re-generation if IRN already exists.
- **E-way bill generation** — takes optional `vehicleNo` / `distance`; requires IRN to exist first; writes `ewayBillNo` onto `qk_invoices`.
- **IRN cancellation** — accepts `cancelReason`, calls IRP cancel API, clears IRN/ACK fields on success.
- **E-invoice audit log** — every IRP call (success or failure) is appended to `qk_einvoice_log` with full request/response payloads (credentials scrubbed before insert). (`getEinvoiceLog`, `getComplianceStatus`)
- **GSP credential management** — per-tenant credentials stored with AES-256-GCM encryption (`QK_CREDENTIAL_ENCRYPTION_KEY` env var; falls back to a fixed dev-only key). Supports sandbox/live mode toggle, optional client ID + client secret for GSP APIs. (`saveGspCredentials`, `getGspCredentials`, `testGspCredentials`)
- **Web API routes** — `POST invoices/[id]/generate-einvoice`, `POST invoices/[id]/generate-eway`, `POST invoices/[id]/cancel-einvoice`, `GET invoices/[id]/einvoice-log`, `GET/POST compliance/credentials`, `POST compliance/credentials/test` — all wrapped by `withApiGuard`.
- **Invoice detail page** (`/dashboard/billing/invoices/[id]`) — shows IRN badge, e-way badge, compliance action buttons (mode-aware, permission-gated), line items table, and the full einvoice log with action/status/error columns.
- **Settings page** (`/dashboard/settings/compliance`) — credential form (GSTIN, username, encrypted password, client ID/secret, sandbox/live toggle) with mode indicator banner and test-connection button.
- **Webhooks:** `qk.einvoice.irn_generated`, `qk.einvoice.irn_cancelled`, `qk.einvoice.eway_generated`.
- **Tables:** `qk_einvoice_log`, `qk_gsp_credentials`.

---

## Permissions at a glance

Each capability above is gated by a `qk:*` action mapped to roles in `qk-shared/permissions.ts`:

| Module | Key actions | Primary role(s) |
|---|---|---|
| qk-enquiry | `qk:enquiry:*`, `qk:followup:manage`, `qk:quotation:*` | sales, factory_admin |
| qk-inventory | `qk:inventory:read|adjust|transfer` | store_keeper, factory_admin |
| qk-bom | `qk:bom:create|update|publish`, `qk:process:manage` | production_manager, factory_admin |
| qk-sales | `qk:sales-order:read|create|update|fulfill` | sales, store_keeper (fulfill) |
| qk-purchase | `qk:purchase:read|create|update|approve|receive` | purchase, factory_admin/production_manager (approve), store_keeper (receive) |
| qk-billing | `qk:invoice:read|create|update|cancel`, `qk:dispatch:read|create` | sales (invoice), store_keeper (dispatch), factory_admin (all) |
| qk-compliance | `qk:compliance:generate-einvoice|generate-eway|cancel-einvoice|manage-credentials` | sales (generate/cancel), factory_admin (all) |

See the [Overview → Roles](10-overview.md#roles) table for the full role matrix.

---

## Settings (always on — cross-module)

The Settings area (`/dashboard/settings/*`) is tenant-wide, wired into the skeleton shell, and not guarded by a feature flag.

| Tab | Path | Who | What |
|---|---|---|---|
| General | `/dashboard/settings` | admin/owner | Org name + slug (read-only for members) |
| Branding | `/dashboard/settings/branding` | admin/owner | Logo, primary color, custom CSS |
| Company Profile | `/dashboard/settings/company` | factory_admin / owner | Seller block for all documents (legal/trade name, GSTIN, address, bank) |
| Members | `/dashboard/settings/members` | all (edit: owner/admin) | List members; owner/admin can change roles and invite new members |
| Audit Logs | `/dashboard/settings/audit` | all | Paginated audit log with module/action/date filters |
| Usage | `/dashboard/settings/usage` | owner/admin | 30-day API/AI call rollup and token costs |
| Compliance | `/dashboard/settings/compliance` | factory_admin / owner | GSP credentials for P8 e-invoice (sandbox/live toggle, test-connection) |

### Members management

- **List** — shows every member of this tenant (name, email, role badge, join date). Uses `selectDistinctOn` on `userId` to guard against duplicate membership rows.
- **Role editing** (`PATCH /api/qk/members/:membershipId`) — owner/admin can change a member's role (`admin | member`; owner can also set `owner`). Guards: cannot change your own role; cannot demote the last owner.
- **Invite** (`POST /api/qk/members/invite`) — owner/admin can invite by email + name + role. If the user already exists globally, a new membership is created; if new, a user + credential is provisioned. Checked against `"member:invite"` platform permission.

---

## Cross-cutting: Security & Observability Layer (added October 2026)

These are not a phase — they apply across all shipped modules.

### API Guard (`withApiGuard`)

Every `api/qk/*` and `api/ai/*` route handler is wrapped with `withApiGuard` from `apps/web/lib/api-handler.ts`:
- **15 s hard timeout** → 504; unified error → HTTP status mapping (Unauthorized → 401, Forbidden → 403, Not found → 404).
- **Optional per-tenant rate limiting** — fixed-window Upstash Redis, 120 req/tenant/min, no-op in dev (`DISABLE_REDIS=true`).
- **Auto-metering** — fire-and-forgets one `api_call` metric into `meter_usage_events` via `@nimasu/platform-metering`.
- **Request context** — sets `AsyncLocalStorage` with `actorIp` + `actorUa` so every downstream `logAuditEvent` call in the handler inherits them automatically via the `@/lib/audit` wrapper.

### Audit Enrichment

`apps/web/lib/audit.ts` wraps `@nimasu/platform-audit`'s `logAuditEvent` to auto-merge IP and User-Agent from `AsyncLocalStorage`. All routes import from `@/lib/audit` rather than directly from the platform package. The wrapper returns `void` (not `Promise<void>`) — audit logging is fire-and-forget; failures are surfaced via `.catch(console.error)` without blocking the response.

**Module-gating:** The wrapper checks `tenant.activeModules.includes("audit")` before writing. Uninstalling the `audit` module for a tenant immediately stops all audit writes for that tenant at zero extra DB cost — `getTenantContext()` reads module state from request headers already set by Edge middleware.

`getAuditLogs` now accepts `AuditLogFilters` (moduleId, action keyword, from/to date range). The settings/audit page shows filtered results with pagination, an IP column, and human-readable action labels.

**Retention policy (not yet enforced — < 10 tenants):** `audit_logs` should be pruned at 90 days per tenant. When audit volume warrants it, schedule a Postgres cron job: `DELETE FROM audit_logs WHERE created_at < NOW() - INTERVAL '90 days' AND tenant_id = $1`. Run per-tenant at a quiet hour to avoid locking. The composite index `audit_logs_tenant_created_idx` on `(tenant_id, created_at)` makes this efficient.

### Usage Metering (`@nimasu/platform-metering`)

New platform package recording quantitative usage. `settings/usage` (factory_admin / owner / admin) shows a 30-day rollup: total API calls, AI calls, token count, and estimated AI cost.

### Telemetry CTAs (`data-track`)

`data-track` attributes added to all primary CTA buttons (New/Import/Apply-recommendation/status-change transitions). Clicks are captured as `telemetry:feature.click` events by the existing `TelemetryProvider` delegated handler and written to `audit_logs` via `POST /api/telemetry`.

