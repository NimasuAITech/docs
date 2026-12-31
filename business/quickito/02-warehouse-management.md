# Quickito — Warehouse & Inventory Management

Quickito treats the warehouse as the **single source of truth** for physical stock across raw materials, work-in-progress (WIP), consumables, and finished goods. Rather than mutating stock counts directly, Quickito uses an **immutable double-entry-style stock ledger** backed by database triggers.

---

## 1. Core Inventory Architecture

```mermaid
flowchart TD
    UOM["UoM Master (qk_uom)<br/>PCS · NOS · KG · MTR · SET · LOT · BOX"] --> ITEM["Item Master (qk_items)<br/>SKU · Type · HSN · GST · Cost · Selling Price · Reorder Level"]
    WH["Warehouse Master (qk_warehouses)<br/>Multi-site / Default Warehouse"] --> LEDGER["Stock Ledger (qk_stock_ledger)<br/>Append-only: in · out · adjust · transfer"]
    ITEM --> LEDGER
    LEDGER -->|"PostgreSQL Trigger<br/>tr_qk_ledger_to_balances"| BAL["Stock Balances (qk_stock_balances)<br/>available_qty · reserved_qty"]
```

---

## 2. How Quickito Manages a Warehouse

### A. Item Master & Stock Creation Wizard
- **SKU & Classification**: Items are categorized as `finished_good`, `raw_material`, `wip`, or `consumable`.
- **Tax & Valuation**: Each SKU stores its `HSN/SAC` code, default `GST %`, `Standard Cost` (for inventory valuation), and `Selling Price` (for commercial quoting).
- **Reorder Point Control**: Setting `reorder_level` enables automatic low-stock alerts when total available quantity across warehouses falls below threshold.
- **3-Step Stock Item Wizard**: Operators can create a new SKU, set pricing/reorder rules, and post **Opening Stock** into a chosen warehouse in one transaction.

### B. Dedicated Unit of Measure (UoM) Master (`quickito.qk_uom`)
- Standard UoMs (`PCS`, `NOS`, `KG`, `MTR`, `SET`, `LOT`, `BOX`) are maintained in a dedicated tenant-isolated table (`qk_uom`) and seeded automatically via both `pnpm migrate` and `pnpm seed`.
- Every item links to `qk_uom` via `uom_id`, ensuring consistent units across Inquiries, Quotations, Sales Orders, Deliveries, and Stock Reports.

### C. Multi-Warehouse Operations
- **Stock Adjustments**: Record physical count variances, scrap/loss, or manual receipts (`GRN`, `COUNT`, `SCRAP`, `OPENING`) with reason codes (`qk_movement_reasons`) and audit trails.
- **Inter-Warehouse Transfers**: Atomically posts two linked ledger entries in a single transaction—an outward movement from the source warehouse and an inward movement to the destination warehouse.
- **Movement History**: Every stock change is traceable to a user, timestamp, reason code, and source document (`delivery`, `transfer`, `opening_stock`, `grn`).

### D. Automated Outbound Warehouse Pattern
1. **Commercial Creation**: Items created in Inventory are immediately selectable in Inquiries and Quotations.
2. **Order & Invoice**: Quantities carry forward to Sales Orders and Tax Invoices.
3. **Delivery Staging**: Creating a Delivery stages the shipment against an Invoice/Sales Order.
4. **Dispatch & Deduction**: Creating a Dispatch (or marking a Delivery `dispatched`/`delivered`) deducts the exact delivered quantities from the selected warehouse's `qk_stock_balances` via `qk_stock_ledger`.

---

## 3. Related Documentation

- [Business Lifecycle & Requirements](./01-business-lifecycle.md)
- [ERP Scope & Coverage](./03-erp-coverage.md)
- [Quickito Modules (Technical)](../architecture/verticals/quickito/15-modules.md)
