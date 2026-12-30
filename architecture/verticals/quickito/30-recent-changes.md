# Recent changes (December 2026)

## Sales flow
- Inquiries carry ownership fields and per-item technical details.
- Draft quotations are editable, have default terms and need owner or admin approval before being sent or accepted.
- Draft sales orders support line editing, per-line discount and adding lines from an inquiry.
- Sales order status creates documents: confirmed → draft invoice, ready → delivery, dispatched → dispatch.

## Billing
- Invoice wizard with place of supply (CGST + SGST or IGST) and uninvoiced quantity limits.
- List and detail screens for invoices, deliveries and dispatches.

## User interface
- Create screens use the shared side sheet.
- Table and Timeline views behind `FEATURE_TIMELINE`.
- Global text scale: `--ui-scale` in `apps/web/app/globals.css`.
- Updated sidebar and top bar, and a save progress indicator.

## Accounts and platform
- Trial billing, module pricing and currencies.
- Support tickets, notifications, general settings, password change and member management.
- Platform admin app: pricing and support pages; module changes now clear the tenant cache.

## Migrations
`0016`–`0020` add discount, approval, item and document details. `0021` covers dispatch and deliveries, `0022` support tickets.
