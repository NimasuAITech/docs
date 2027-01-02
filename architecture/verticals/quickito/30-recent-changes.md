# Recent changes (December 2026 – January 2027)

## Sales & Commercial flow
- **Inquiries**: Carry customer ownership fields (alphabetic-only Customer Owner positioned beside phone), country-code dropdown + phone number validation, and per-item technical details.
- **Quotations**: Draft quotations are editable (redundant T&C preview removed when editable textarea is open), pre-filled from inquiries, and require owner or admin approval before being sent or accepted.
- **Sales Orders**: Draft sales orders support line editing, per-line discount, and adding lines from an inquiry; pre-filled from quotations. Status transitions create downstream documents: confirmed → draft invoice, ready → delivery, dispatched → dispatch.

## Engineering, Purchase & Inventory
- **Stepped Wizards**: BoM (`BomForm`), Purchase Request (`PurchaseRequestForm`), Purchase Order (`PurchaseOrderForm`), and Goods Receipt Note (`GrnForm`) now use stepped wizards matching the Inquiry/Quotation/Sales Order UX.
- **Purchase Requests & Orders**: Added Purchase Request detail page (`/dashboard/purchase/requests/[id]`) and API (`/api/qk/purchase/requests/[id]`). Purchase Orders support Admin/Owner approval decisions (`/api/qk/purchase/orders/[id]/decision`).
- **Line Items & UoM**: Unified `LineEditor` styling with the app theme, stock-item picker, and UoM dropdown (`qk_uoms`).
- **Stock Import**: Added `/api/qk/inventory/import`, `StockImportSheet`, and `/dashboard/inventory/import` to import stock items from TXT, DOC/DOCX, CSV, and Excel (`.xlsx`/`.xls`), with optional AI Gateway extraction.

## Billing & Dispatch
- Invoice wizard with place of supply (CGST + SGST or IGST), uninvoiced quantity limits, and PDF export matching quotation/sales-order PDFs.
- List and detail screens for invoices, deliveries, and dispatches (supporting multiple deliveries per dispatch).

## User interface & Design system
- **Light & Dark Themes**: Updated `apps/web/app/globals.css` and `BrandingStyle.tsx` so tenant primary/accent branding colors apply consistently across all installed modules in both light and dark modes.
- **Table & Typography**: Aligned `DataTable` row heights, cell padding, header labels, and text sizes (`globals.css`, `data-table.tsx`) with the reference design system.
- **Unified CTAs & Navigation**: Standardized primary CTA buttons (`+` icon without redundant "New" prefix) across list pages and wizards; renamed the first sidebar item to **Home** with a home icon.
- **Timelines View**: Implemented `TimelineGrid` across Inquiries, Quotations, Sales Orders, Inventory Movements, Invoices, Deliveries, and Dispatches, gated behind the `has_timelines` tenant feature flag.
- **AI Gateway Gating**: Added `AiGatewayProvider` (`ai-gateway-context.tsx`) so the AI Context Panel and AI Import controls render only when the `ai-gateway` module is enabled for the tenant.

## Settings, Company Profile & Default Terms
- **Consistent Settings Layout**: Aligned all settings tabs (General, Branding, Compliance, Landing Page, Company Profile, Warehouses & Stores) with consistent form styling and per-tab Save buttons.
- **General & Warehouses**: Made the tenant URL slug read-only (one-time signup) and moved **Warehouses & Stores** configuration (`/api/qk/settings/warehouses`) under General settings.
- **Default Terms & Conditions**: Seeded a 7-point `DEFAULT_COMPANY_TERMS` in `qkCompanyProfile` (for demo, trial, and newly signed-up tenants) and wired it as the default across Quotations, Sales Orders, Invoices, and Purchase Orders.

## Accounts, Platform & Developer Docs
- Trial billing, per-module pricing, and multi-currency support; support tickets, notifications, password change, and member management.
- Non-blocking cache/startup initialization (`instrumentation.ts`, `middleware.ts`, `register-modules.ts`).
- **Internal Swagger Docs**: Added OpenAPI 3.0 spec (`/api/internal/openapi`) and Swagger UI (`/internal/docs`) accessible internally only (disabled on live/production).

## Migrations
`0016`–`0020` add discount, approval, item, and document details. `0021` covers dispatch and deliveries, `0022` support tickets, `0023` UoM master (`qk_uoms`).
