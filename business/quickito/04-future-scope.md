# Quickito — Future ERP Scope & Roadmap

While Quickito already covers the core **Quote-to-Cash**, **Warehouse Ledger**, **Procurement**, and **Shop-Floor** lifecycle, the following capabilities represent natural next-phase expansions to turn Quickito into a full-enterprise ERP suite.

---

## 1. Advanced Warehouse & Inventory Scope

- **Hard Stock Reservation & ATP (Available-to-Promise)**:
  - Automatically increment `qk_stock_balances.reserved_qty` when a Sales Order is confirmed and release/convert reservations into `"out"` ledger entries on Dispatch.
  - Show real-time `Available = On Hand − Reserved` directly inside Quotation and Sales Order line-item pickers.
- **Batch / Lot & Serial Number Traceability**:
  - Full UI for `qk_stock_batches` with manufacturing/expiry dates, FIFO/FEFO picking rules, and lot-level recall reports from raw material GRN through finished-good dispatch.
- **Bin / Rack Location & Cycle Counting**:
  - Sub-warehouse bin/aisle tracking, mobile barcode/QR scanning for Put-Away and Pick-Pack-Ship, and scheduled blind cycle counts.

---

## 2. Planning & Supply Chain Automation

- **MRP (Material Requirements Planning)**:
  - Explode confirmed Sales Orders through multi-level BoMs (`qk-bom`), net against `available_qty` + open Purchase Orders, and auto-suggest Purchase Requisitions and Production Orders.
- **Three-Way Invoice Matching**:
  - Automated reconciliation between **Purchase Order ↔ GRN ↔ Supplier Bill** before accounts payable approval.
- **Returns Management (RMA & Credit/Debit Notes)**:
  - Customer sales returns returning inspected stock back into quarantine or available warehouse bins, plus GST credit notes.

---

## 3. Financial Accounting & General Ledger (ERP Finance)

- **Chart of Accounts & Automated Journal Entries**:
  - Auto-post double-entry journals on Invoice finalisation (AR / Revenue / GST Payable), GRN receipt (Inventory / GRN Clearing), and Dispatch (COGS / Inventory).
- **AR/AP Aging & Payment Reconciliation**:
  - Customer/vendor ledgers, automated payment reminders, and Razorpay/Stripe payment link reconciliation.

---

## 4. External Portals & Integrations

- **Customer & Supplier Portals**:
  - Self-service portal for customers to accept quotations, download invoices, and track dispatches; supplier portal for PO acknowledgment and ASN (Advance Shipping Notice) upload.
- **Shipping Carrier & Tally/Zoho Books Sync**:
  - Webhook and API connectors for courier tracking, GSTN live filing, and external accounting exports.

---

## 5. Related Documentation

- [Business Lifecycle & Requirements](./01-business-lifecycle.md)
- [Warehouse & Inventory Management](./02-warehouse-management.md)
- [ERP Scope & Coverage](./03-erp-coverage.md)
- [Quickito Phased Rollout (Technical)](../architecture/verticals/quickito/17-phased-rollout.md)
