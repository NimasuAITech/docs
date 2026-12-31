# Quickito — Business Lifecycle & Requirements

Quickito is designed around a continuous **Order-to-Cash (O2C)** and **Warehouse Fulfillment** lifecycle for small-to-mid manufacturing and distribution businesses. Every downstream document inherits context from its upstream source so operators never re-type customer, pricing, or item details.

---

## 1. End-to-End Business Flow

```mermaid
flowchart LR
    INQ["1. Sales Inquiry<br/>(INQ-xxxx)"] --> QT["2. Quotation<br/>(QT-xxxx)"]
    QT --> SO["3. Sales Order<br/>(SO-xxxx)"]
    SO --> INV["4. Tax Invoice<br/>(INV-xxxx)"]
    INV --> DEL["5. Delivery<br/>(DEL-xxxx)"]
    SO -.-> DEL
    DEL --> DSP["6. Dispatch<br/>(DSP-xxxx)"]
    DSP -->|"Auto-deducts stock"| WH["7. Warehouse Stock<br/>(qk_stock_ledger → qk_stock_balances)"]
```

---

## 2. Stage-by-Stage Requirements & Behavior

### Stage 1: Sales Inquiry (`qk-enquiry`)
- **Purpose**: Capture incoming customer demand, target pricing, response due date, and technical specifications.
- **Unique Customers**: Customer dropdowns across all commercial screens deduplicate parties so each customer appears once.
- **Stock Catalog Integration**: Operators can pick existing SKUs directly from the inventory master (`qk_items`), which pre-fills the item description and standard Unit of Measure (`qk_uom`).
- **Auto-Numbering**: Inquiry numbers (`INQ-xxxx`) are generated automatically on save.

### Stage 2: Quotation (`qk-enquiry`)
- **Purpose**: Build a costed commercial offer with GST, discounts, validity date, and approval workflow.
- **Prefilling from Inquiry**: Selecting an Inquiry (or clicking **Convert to Quotation**) automatically pre-fills:
  - Customer (`partyId`)
  - Owner & Internal Notes
  - Valid-until date (from Inquiry follow-up/response due date)
  - All requested line items (description, quantity, UoM, target rate, default GST)
- **Auto-Numbering**: Quotation numbers (`QT-xxxx`) are assigned automatically on save; no manual number entry is shown.

### Stage 3: Sales Order (`qk-sales`)
- **Purpose**: Lock in confirmed customer demand, PO reference, delivery schedule, and commercial terms.
- **Prefilling from Quotation**: Selecting a Quotation (or opening `/dashboard/sales-orders/new?quotationId=...`) automatically pre-fills:
  - Customer (`partyId`)
  - Owner, Notes, and Terms & Conditions
  - Discount percentage & Delivery due date
  - All costed line items (description, quantity, UoM, rate, GST)

### Stage 4: Tax Invoice (`qk-billing`)
- **Purpose**: Generate GST-compliant invoices (CGST + SGST for intra-state, IGST for inter-state) against billable Sales Order quantities.
- **Prefilling from Sales Order**: Selecting a Sales Order loads the customer and remaining uninvoiced line quantities (`billableLines`), preventing over-invoicing.
- **Auto-Numbering**: Invoice numbers (`INV-xxxx`) are generated automatically on save.

### Stage 5: Delivery (`qk-billing`)
- **Purpose**: Stage goods leaving the factory/warehouse against a Tax Invoice or Sales Order.
- **Prefilling from Invoice**: Selecting an Invoice immediately previews and pre-fills:
  - Customer name & Sales Order reference
  - Shipping/delivery address
  - Line items & quantities to be delivered

### Stage 6: Dispatch & Warehouse Stock Deduction (`qk-billing` + `qk-inventory`)
- **Multi-Delivery Consolidation**: A single Dispatch (`DSP-xxxx`) can consolidate **one or more Deliveries** (`qk_dispatch_deliveries`) sharing a vehicle, LR number, and transporter.
- **Warehouse Selection & Automatic Stock Update**:
  - When dispatching (or when a delivery is marked `dispatched` / `delivered`), Quickito identifies the source warehouse and posts `"out"` movements to `qk_stock_ledger` for each delivered item.
  - A PostgreSQL trigger (`tr_qk_ledger_to_balances`) immediately updates `qk_stock_balances.available_qty` in the same transaction.
  - Deduction is **idempotent** per delivery (`reference_type = 'delivery'`, `reference_id = delivery_id`), ensuring stock is never deducted twice if a delivery transitions from `dispatched` to `delivered`.

---

## 3. Technical Cross-References

- [Quickito Technical Overview](../architecture/verticals/quickito/10-overview.md)
- [Quickito Module Capabilities](../architecture/verticals/quickito/15-modules.md)
- [Warehouse & Inventory Management](./02-warehouse-management.md)
- [ERP Scope & Coverage](./03-erp-coverage.md)
- [Future ERP Scope](./04-future-scope.md)
