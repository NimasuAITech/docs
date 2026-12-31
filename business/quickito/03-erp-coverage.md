# Quickito — ERP Scope & Module Coverage

Quickito is built as a **modular manufacturing and distribution ERP** on top of the Nimasu multi-tenant SaaS platform. Tenants only activate and pay for the modules they need.

---

## 1. ERP Domains Currently Handled

| ERP Domain | Module(s) | Capabilities Implemented |
| :--- | :--- | :--- |
| **CRM & Pre-Sales** | `qk-enquiry` | Sales inquiries, follow-up inbox, customer master, multi-revision quotations, margin/discount support, inquiry-to-quote prefill |
| **Sales & Fulfillment** | `qk-sales` | Sales orders, quote-to-SO prefill, partial fulfillment tracking (`fulfilled_qty`), customer PO tracking |
| **Inventory & Warehouse** | `qk-inventory` | Multi-warehouse stock balances, append-only ledger, stock item wizard, UoM master (`qk_uom`), reorder alerts, adjustments, inter-warehouse transfers |
| **Engineering & BoM** | `qk-bom` | Multi-level Bill of Materials, revisions, component costing, routing & tooling |
| **Procurement** | `qk-purchase` | Supplier master, purchase requisitions, purchase orders, Goods Receipt Notes (GRN), approvals |
| **Production & Shop Floor** | `qk-production`, `qk-jobwork` | Production orders, shift scheduling, subcontracting/job-work challans & material custody |
| **Quality & Maintenance** | `qk-quality`, `qk-machines` | Inspection templates, incoming/in-process/final QC, machine assets & preventive maintenance |
| **Billing & Logistics** | `qk-billing` | GST tax invoices (CGST/SGST/IGST), PDF export, deliveries, multi-delivery dispatches, automatic warehouse stock deduction |
| **Tax Compliance** | `qk-compliance` | GST e-invoicing (IRN/Ack) and e-way bill readiness |
| **Analytics & AI** | `qk-analytics`, `ai-gateway` | Executive KPIs, cross-module operational metrics, AI document extraction (`AiImportButton`) |
| **Platform & Governance** | Platform Core | Multi-tenant RLS isolation, role-based access control (RBAC), 14-day trials, per-module billing, custom branding, support tickets, audit logs |

---

## 2. What Makes Quickito Different from Traditional ERPs

1. **Modular SaaS Architecture**: Factories can start with Commercial + Inventory (`Starter`) and turn on BoM, Production, QC, or Compliance (`Growth` or per-module) without migrating software.
2. **Connected Context**: Every document links to its upstream and downstream records with automatic prefilling, reducing manual data entry errors.
3. **Tenant-Isolated Multi-Plant Support**: Row-Level Security (`withTenant`) guarantees strict data isolation per organization while supporting multiple warehouses per tenant.

---

## 3. Related Documentation

- [Business Lifecycle & Requirements](./01-business-lifecycle.md)
- [Warehouse & Inventory Management](./02-warehouse-management.md)
- [Future ERP Scope](./04-future-scope.md)
- [Quickito Technical Overview](../architecture/verticals/quickito/10-overview.md)
