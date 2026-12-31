# Quickito (Manufacturing) Vertical — Overview

## Context

The Quickito vertical is a set of installable **manufacturing ERP** modules that sit on the same platform core as Learnity. It targets small-to-mid factories: sales enquiry → quotation → sales order → production → dispatch/invoicing, plus stock, BoM, purchase, jobwork, quality, machine maintenance, and cross-module analytics.

Platform core (auth, file service, AI gateway, payments, notifications, audit) is assumed complete before building this vertical.

The vertical is scaffolded from `../platform/sample-vertical` and follows every platform invariant defined in `docs/architecture/platform/*` — one Postgres schema (`quickito`), RLS via `withTenant`, module registration via `qk-shared`, skeleton-host `apps/web`, and (added in this doc) an Expo `apps/mobile`.

## Business & ERP Documentation

- [Business Lifecycle & Requirements](../../../business/quickito/01-business-lifecycle.md) — Order-to-Cash flow, prefilling across Inquiry → Quotation → Sales Order → Invoice → Delivery → Dispatch, and stock deduction.
- [Warehouse & Inventory Management](../../../business/quickito/02-warehouse-management.md) — Stock ledger architecture, UoM master (`qk_uom`), Stock Item Wizard, and multi-warehouse operations.
- [ERP Scope & Module Coverage](../../../business/quickito/03-erp-coverage.md) — Which ERP domains Quickito currently handles.
- [Future ERP Scope & Roadmap](../../../business/quickito/04-future-scope.md) — Planned capabilities (MRP, batch traceability, GL accounting, portals).

---

## Module Dependency Graph

```mermaid
graph TD
    P0["Phase 0 — Masters<br/>company · parties · items · warehouses<br/>(qk-shared, always on)"]

    P0 --> Enq["qk-enquiry<br/>Enquiries · Quotations · Follow-ups"]
    P0 --> Inv["qk-inventory<br/>Ledger · Balances · Batches"]
    Inv --> Bom["qk-bom<br/>BoM · Routing · Machines-lite · Tools"]
    Enq --> SO["qk-sales<br/>Sales Orders · Fulfillment"]
    Inv --> SO
    Bom --> SO

    Inv --> Pur["qk-purchase<br/>PR · PO · GRN · Approvals"]
    SO --> Prod["qk-production<br/>Production Orders · Shifts · Live Logs"]
    Bom --> Prod
    Prod --> JW["qk-jobwork<br/>JW Orders · Issue/Receipt · Ledger"]
    Prod --> QC["qk-quality<br/>Templates · Inspections · Records"]
    Pur --> QC
    SO --> Bill["qk-billing<br/>Invoices · Deliveries · Dispatch"]
    Prod --> Bill
    Bill --> Comp["qk-compliance<br/>E-invoice · E-way bill · GSP"]
    Prod --> Mach["qk-machines<br/>Assets · PM · Breakdowns · Utilization"]

    Enq --> An["qk-analytics<br/>Executive dashboard · Reports"]
    SO --> An
    Inv --> An
    Pur --> An
    Prod --> An
    QC --> An
    Bill --> An
    Mach --> An

    style P0 fill:#fef3c7
    style An fill:#f8e8e8
```

**Install order**: Phase 0 masters are always on. From Phase 1 onward, install modules in phase order — each phase names its `dependsOn` in the `ModuleManifest`, and `qk-analytics` gracefully degrades if any upstream module is uninstalled.

---

## Platform Dependencies

```mermaid
graph LR
    subgraph "Platform Core (required)"
        FS["file-service<br/>(quotation/invoice/PO PDFs,<br/>attachments)"]
        AI["ai-gateway<br/>(quotation copy assist,<br/>analytics narratives)"]
        Notif["notifications<br/>(follow-ups, PO approval,<br/>breakdown alerts)"]
        Audit["audit<br/>(all qk events logged)"]
        FF["feature-flags<br/>(qk:* per module)"]
    end

    subgraph "Quickito Vertical"
        E["qk-enquiry"]
        I["qk-inventory"]
        B["qk-bom"]
        S["qk-sales"]
        P["qk-purchase"]
        Pr["qk-production"]
        J["qk-jobwork"]
        Q["qk-quality"]
        Bi["qk-billing"]
        C["qk-compliance"]
        M["qk-machines"]
        A["qk-analytics"]
    end

    FS --> E
    FS --> S
    FS --> P
    FS --> Bi
    Notif --> E
    Notif --> P
    Notif --> M
    AI --> A
    Audit --> E
    Audit --> S
    Audit --> P
    Audit --> Pr
    Audit --> Bi
    FF --> E
    FF --> I
    FF --> B
    FF --> S
    FF --> P
    FF --> Pr
    FF --> J
    FF --> Q
    FF --> Bi
    FF --> C
    FF --> M
    FF --> A
```

---

## Roles

Defined in [`quickito/src/modules/qk-shared/src/permissions.ts`](../../../quickito/src/modules/qk-shared/src/permissions.ts). Single source of truth for the whole vertical:

| Role | Owns |
|---|---|
| `factory_admin` | Everything (super-user inside the vertical) |
| `production_manager` | BoM, production planning, machines, cross-module reports |
| `sales` | Enquiry, quotation, sales order, own reports |
| `purchase` | PR/PO drafting; approvals go to factory_admin/production_manager |
| `store_keeper` | Stock in/out/transfer, GRN, dispatch, JW material issue/receipt |
| `quality_inspector` | QC templates + inspections |
| `operator` | Log production output, log breakdowns (mobile-first) |

Guardrails: every `can(user, action)` call goes through `qk-shared/permissions.ts`; individual modules never declare their own permissions.

---

## Apps

- **`apps/web`** (this repo) — vertical-agnostic skeleton host from `../platform`; the Quickito vertical's routes + UI + shim are synced in via `pnpm vertical:dev quickito`. Uses `withTenant` for every data query.
- **`apps/mobile`** (this repo) — Expo 51 / React Native. Same tenant-aware auth flow as the Learnity mobile app. Screens are built phase-by-phase alongside each module; see [Mobile App plan](20-mobile-app.md).
- **`apps/admin`** (in `../platform`) — provisioning + `/quickito-marketing` landing (Phase 5).

## Docs in this section

- [10 · Overview](10-overview.md) — this document
- [15 · Module Capabilities](15-modules.md) — per-module overview + functional capabilities (shipped P1–P6)
- [17 · Phased Rollout](17-phased-rollout.md) — the phase-by-phase build plan
- [25 · UI/UX & AI](25-ui-and-ai.md) — shell redesign, responsive/mobile spec, pluggable AI + document extractor
- [20 · Mobile App](20-mobile-app.md) — Quickito mobile scope, screens per phase, scaffold

