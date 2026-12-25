# Quickito Mobile App

Expo 51 / React Native app that mirrors the Learnity mobile app pattern. Ships alongside the vertical — every module phase adds screens + `@nimasu/qk-api-client` hooks in lockstep with the web pages.

- Repo location: `quickito/apps/mobile/`
- API client package: `quickito/packages/api-client/` (published locally as `@nimasu/qk-api-client`)
- Runs against the tenant-facing `apps/web` backend at `EXPO_PUBLIC_API_URL` (falls back to Metro LAN host → `localhost:3000`)

**As-built status (commit `5bb4798`):** Phases 1–8 are fully implemented in both the API client and mobile screens.

---

## Why a dedicated mobile app

Manufacturing floor work is inherently **mobile-first**: store keepers scanning stock, operators logging output, quality inspectors filling checklists, sales reps taking enquiries in the field. The web app owns the desktop admin surface; the mobile app owns the shop-floor + field surface.

The split is deliberate — both apps talk to the **same** `apps/web` API routes over HTTPS, so there is no separate backend or duplicate business logic. Tenant + auth headers are set on every request by the shared `qk-api-client` (`x-tenant-slug`, `Authorization: Bearer <token>`).

---

## Scaffold overview

```
quickito/apps/mobile/
├── app.json                   # Expo config (Quickito name, bundle id, scheme)
├── eas.json                   # EAS build profiles (dev / preview / production)
├── package.json               # @nimasu/qk-mobile
├── babel.config.js            # nativewind + module-resolver
├── tailwind.config.js         # nativewind preset + Quickito palette
├── tsconfig.json              # extends @nimasu/tsconfig/react-native.json
├── global.css                 # tailwind directives
├── app/
│   ├── _layout.tsx            # QueryClient + Auth bootstrap + Stack (all stack routes registered)
│   ├── +not-found.tsx
│   ├── (auth)/
│   │   ├── _layout.tsx
│   │   └── sign-in.tsx
│   ├── (tabs)/
│   │   ├── _layout.tsx        # Dashboard | Enquiries | Quotations | Follow-ups | Stock | Orders | Purchase | Billing | Profile
│   │   ├── index.tsx          # Dashboard (KPI cards + pipeline sparkline)
│   │   ├── enquiries.tsx      # P1 — list + search + status filter
│   │   ├── quotations.tsx     # P1 — list + status filter
│   │   ├── followups.tsx      # P1 — today / overdue / upcoming
│   │   ├── stock.tsx          # P2 — stock list with below-reorder alerts
│   │   ├── sales-orders.tsx   # P4 — SO list with status filters
│   │   ├── purchase.tsx       # P6 — PO list with approval inbox
│   │   ├── billing.tsx        # P7 — invoice list with IRN badge
│   │   └── profile.tsx        # User + sign-out
│   ├── stock/
│   │   └── [id].tsx           # P2 — item detail + quick stock adjustment form + movement history
│   ├── sales-orders/
│   │   └── [id].tsx           # P4 — SO detail with line items + fulfilment progress
│   ├── purchase/
│   │   └── [id].tsx           # P6 — PO detail + approve / reject / submit actions
│   └── billing/
│       └── [id].tsx           # P7/P8 — invoice detail + IRN/e-way actions + compliance log
├── components/
│   ├── StatCard.tsx
│   ├── SectionHeader.tsx
│   ├── ListItem.tsx
│   ├── MiniChart.tsx
│   └── TrendPill.tsx
└── lib/
    ├── config.ts              # API_HOST / API_BASE_URL resolution
    ├── auth.ts                # signInWithPassword / signOut / getCurrentUser
    ├── auth-store.ts          # SecureStore token + tenant persistence
    └── auth-context.tsx       # authed / setAuthed context
```

### `packages/api-client` (`@nimasu/qk-api-client`)

```
quickito/packages/api-client/
├── package.json               # @nimasu/qk-api-client
├── tsconfig.json              # extends @nimasu/tsconfig/react.json
├── tsup.config.ts             # nimasuTsup() preset
└── src/
    ├── index.ts               # re-exports client + all hook modules
    ├── lib/client.ts          # ky client + configureApiClient / setAuthToken
    └── hooks/
        ├── enquiries.ts       # P1 — useEnquiries, useEnquiry, useCreateEnquiry, useUpdateEnquiry
        ├── quotations.ts      # P1 — useQuotations, useQuotation, useCreateQuotation, useUpdateQuotationStatus
        ├── followups.ts       # P1 — useFollowups, useEnquiryFollowups, useCreateFollowup, useCompleteFollowup
        ├── inventory.ts       # P2 — useStock, useStockItem, useStockMovements, useStockAdjust, useStockTransfer
        ├── bom.ts             # P3 — useBoms, useBom, useProcesses, usePublishBom
        ├── sales-orders.ts    # P4 — useSalesOrders, useSalesOrder, useSoItems, useConfirmSo
        ├── purchase.ts        # P6 — usePurchaseRequests, usePurchaseOrders, usePurchaseOrder, usePoItems, useSubmitPo, useDecidePo
        ├── billing.ts         # P7 — useInvoices, useInvoice, useDispatches, useFinaliseInvoice
        └── compliance.ts      # P8 — useEinvoiceLog, useGenerateIrn, useGenerateEway, useCancelIrn
```

---

## Auth flow (identical to Learnity mobile)

```mermaid
sequenceDiagram
    participant U as User
    participant M as apps/mobile
    participant W as apps/web /api/auth
    participant DB as db (Better Auth session)

    U->>M: Enter tenant slug + email + password
    M->>W: POST /api/auth/sign-in/email<br/>x-tenant-slug: <slug>
    W->>DB: Verify credentials, create session
    W-->>M: 200 { user }<br/>header set-auth-token: <bearer>
    M->>M: SecureStore.setItemAsync("nimasu.auth.token", bearer)<br/>SecureStore.setItemAsync("nimasu.tenant.slug", slug)
    M->>M: configureApiClient({ baseUrl, tenantSlug }) + setAuthToken(bearer)
    U->>M: Any subsequent screen
    M->>W: GET /api/qk/enquiries<br/>x-tenant-slug + Authorization: Bearer
    W-->>M: 200 { data: Enquiry[] }
```

- Bearer token lives in **SecureStore** (`expo-secure-store`) — never AsyncStorage.
- Every request goes through the `ky` client with a `beforeRequest` hook that stamps `x-tenant-slug` + `Authorization`.
- Cold-start: `_layout.tsx` reads token + tenant from SecureStore, calls `applyClientConfig()`, and routes to `(tabs)` or `(auth)/sign-in` accordingly.

---

## As-built screens per phase

### Phase 1 — Enquiry & Quotation (shipped)
- **Tabs**: Dashboard · Enquiries · Quotations · Follow-ups
- **Screens**: enquiry list (search + status filter) · quotation list · follow-up list (today/overdue/upcoming) · dashboard KPI cards + pipeline sparkline
- **Hooks**: `useEnquiries`, `useEnquiry`, `useCreateEnquiry`, `useUpdateEnquiry`, `useFollowups`, `useEnquiryFollowups`, `useCreateFollowup`, `useCompleteFollowup`, `useQuotations`, `useQuotation`

### Phase 2 — Inventory (shipped)
- **Tab**: Stock
- **Screens**: stock list (search, below-reorder badge) · item detail (stock summary card + quick adjustment form `in`/`out` + movement history)
- **Hooks**: `useStock`, `useStockItem`, `useStockMovements`, `useStockAdjust`, `useStockTransfer`
- Quick adjustment writes to `POST /api/qk/inventory/adjustments`

### Phase 3 — BoM & Process (hooks shipped, screen pending)
- **Hooks**: `useBoms`, `useBom`, `useProcesses`, `usePublishBom`
- BoM tree viewer screen is read-heavy and deferred to the next sprint; hooks are built and exported so it can be added without a breaking api-client change.

### Phase 4 — Sales Orders (shipped)
- **Tab**: Orders
- **Screens**: SO list (search + status filter: draft/confirmed/in_production/ready/dispatched) · SO detail (line items with fulfilment progress %, expected delivery badge)
- **Hooks**: `useSalesOrders`, `useSalesOrder`, `useSoItems`, `useConfirmSo`

### Phase 5 — Not in roadmap (Phase 5 = Parties/Contacts; no dedicated mobile screen — party name shown inline on all list items)

### Phase 6 — Purchase (shipped)
- **Tab**: Purchase
- **Screens**: PO list (status filter: all/pending/approved/received, `Clock` icon on pending POs for visual prominence) · PO detail (line items with received-qty, approve/reject buttons with `Alert.alert` confirmation for pending POs, submit-for-approval for draft/rejected POs)
- **Hooks**: `usePurchaseRequests`, `usePurchaseOrders`, `usePurchaseOrder`, `usePoItems`, `useSubmitPo`, `useDecidePo`

### Phase 7 — Billing & Dispatch (shipped)
- **Tab**: Billing
- **Screens**: invoice list (status filter: all/draft/finalised, IRN badge on finalised+IRN invoices) · invoice detail (outstanding balance, line items with HSN/tax, IRN/e-way bill info panel, compliance log table)
- **Hooks**: `useInvoices`, `useInvoice`, `useDispatches`, `useFinaliseInvoice`

### Phase 8 — GST / E-invoice (shipped)
- **No separate tab** — compliance actions live inside `billing/[id].tsx`
- **Invoice detail compliance panel**: Generate IRN · Generate E-way Bill · Cancel IRN — all with `Alert.alert` confirmation dialogs before API call. Actions only shown when `invoice.status === "finalised"`.
- **Compliance log section**: action, status badge (success/failed/pending), timestamp, error code if failed
- **Hooks**: `useEinvoiceLog`, `useGenerateIrn`, `useGenerateEway`, `useCancelIrn`

---

## Role-based tab bar

Because Quickito serves several very different personas, the tab bar picks its 5 primary destinations from the user's `qkRole` (resolved via `resolveVerticalUsers` on the web session, echoed to mobile in `/api/auth/get-session`).

The current implementation ships all tabs visible to all roles. Role-gated layouts are planned for a future sprint when the operator and quality roles are built out (Phases 9–13).

| Role | Tab 1 | Tab 2 | Tab 3 | Tab 4 | Tab 5 |
|---|---|---|---|---|---|
| `factory_admin` | Dashboard | Enquiries | Sales Orders | Purchase | Billing |
| `sales` | Dashboard | Enquiries | Quotations | Follow-ups | Profile |
| `purchase` | Dashboard | Purchase | Sales Orders | Follow-ups | Profile |
| `store_keeper` | Dashboard | Stock | Purchase | Billing | Profile |
| `production_manager` | Dashboard | Orders | Stock | Purchase | Profile |
| `operator` | Dashboard | My Shift *(P9)* | Log Output *(P9)* | Breakdown *(P12)* | Profile |
| `quality_inspector` | Dashboard | Inspections *(P11)* | Templates *(P11)* | History | Profile |

Phase 1 shipped only the `sales` layout. Phases 2–8 added screens; the tab bar now shows all of them until role-gating is wired in a later sprint.

---

## Upcoming phases (not yet implemented)

| Phase | Module | Mobile surface |
|---|---|---|
| P9 | Production Planning | Shift view + log production output (offline-friendly with `retry: Infinity`) |
| P10 | Job Work | JW status list + receipt entry form |
| P11 | Quality Assurance | Inspection queue + dynamic inspection entry form |
| P12 | Machine Management | Machine list + log breakdown form |
| P13 | Analytics | Executive KPI summary (read-only cards) |

---

## Environment

`quickito/apps/mobile/eas.json` mirrors Learnity's:

| Profile | `EXPO_PUBLIC_API_URL` | Distribution |
|---|---|---|
| `development` | `http://localhost:3000` | internal, dev client |
| `preview` | `https://staging.quickito.app` | internal, apk |
| `production` | `https://app.quickito.app` | store |

Bundle identifiers:
- iOS: `com.nimasu.quickito`
- Android: `com.nimasu.quickito`
- Deep-link scheme: `quickito://`

---

## Dev commands

```bash
# From quickito/ (this repo)
pnpm build:shared        # builds ../platform shared packages + @nimasu/qk-api-client
pnpm dev:mobile          # expo start (Metro)

# From quickito/apps/mobile
pnpm start
pnpm ios                 # simulator
pnpm android             # emulator
pnpm typecheck
pnpm lint
```

`pnpm dev:mobile` in the root delegates to `pnpm --filter @nimasu/qk-mobile start`, matching the Learnity script pattern.

Before running the mobile app after adding new hooks, rebuild the api-client first:

```bash
pnpm --filter @nimasu/qk-api-client build
```

---

## Trade-offs

- **No native module SDK**. We stay in Expo managed workflow to keep OTA + EAS simple. If a phase needs a native-only capability (e.g. barcode scanning for stock, camera-based QR for Phase 8 e-invoice), we adopt an Expo-config-plugin — not a bare workflow.
- **No offline-first DB**. React Query cache + `retry: Infinity` covers occasional connectivity gaps on the shop floor. If any phase needs true offline (Phase 9 production logs are the likeliest), we add `@tanstack/react-query-persist-client` + a small mutation queue — not a full sync engine.
- **Web hosts the heavy editors**. BoM tree editor, question-bank–style form builders, and PDF layout designers stay on the web; mobile is a viewer + entry surface. This keeps the mobile app small and the shared `qk-api-client` free of editor concerns.
- **One codebase, role-aware tabs**. Rather than shipping a separate "operator app" and "sales app", we key the tab bar off `qkRole` — matches the multi-tenant model already used by the web dashboard.
- **Compliance actions on mobile use `Alert.alert` confirmation**. Unlike the web (server-rendered form POSTs), mobile uses React Query mutations with `Alert.alert` confirmation dialogs. The API endpoint, permission check, and IRP gateway behaviour are identical.

