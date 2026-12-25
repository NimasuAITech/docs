# Platform Module System

## The ModuleManifest Contract

Every installable unit — platform module or vertical module — implements `ModuleManifest`. The `_core` is the only non-installable part (always loaded).

```typescript
// packages/types/module.ts
export interface ModuleManifest {
  id: string;                        // 'branding' | 'file-service' | 'edu-courses' | …
  name: string;
  version: string;
  category: 'platform' | 'vertical';
  dependsOn?: string[];              // Module IDs that must be installed first
  navItems?: NavItem[];              // Dashboard sidebar entries this module adds
  settingsTabs?: SettingsTab[];      // Tenant settings tabs this module adds
  adminTabs?: AdminTab[];            // Super-admin panel tabs
  dbTables?: string[];               // Drizzle table names owned by this module
  inngestFunctions?: InngestFunction[];
  webhookEvents?: string[];          // Events this module can emit
  apiPrefix?: string;                // e.g. '/api/v1/edu/courses'
  onInstall?: (tenantId: string) => Promise<void>;   // Provisioning hook
  onUninstall?: (tenantId: string) => Promise<void>; // Cleanup hook
}
```

---

## Module Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Registered : App startup<br/>manifest loaded into module_registry

    Registered --> Installing : Tenant clicks Install<br/>onInstall() runs

    Installing --> Active : onInstall() succeeds<br/>status = active

    Installing --> Failed : onInstall() throws<br/>status = failed

    Active --> Disabled : Tenant or admin disables<br/>status = disabled

    Disabled --> Active : Tenant re-enables

    Active --> Uninstalling : Tenant uninstalls<br/>onUninstall() runs

    Disabled --> Uninstalling : Tenant uninstalls

    Uninstalling --> Registered : onUninstall() succeeds<br/>tenant_modules row deleted
```

---

## Module Registry Database Tables

```
module_registry           # Platform-level: all known modules
  id, module_id (unique), manifest jsonb, is_core, created_at

tenant_modules            # Per-tenant installed modules
  id, tenant_id, module_id,
  status (active|disabled|installing|failed),
  config jsonb,           # Module-specific config (AI model limits, storage quota, etc.)
  installed_at, installed_by
  UNIQUE(tenant_id, module_id)
```

---

## How Modules Are Loaded at Runtime

```mermaid
sequenceDiagram
    participant Browser
    participant MW as middleware.ts<br/>(Edge)
    participant Redis as Upstash Redis
    participant Layout as dashboard/layout.tsx
    participant DB as Neon Postgres

    Browser->>MW: GET tenant.platform.com/dashboard
    MW->>Redis: GET tenant:{slug}
    alt Cache hit
        Redis-->>MW: {id, modules: ["branding","edu-courses",...]}
    else Cache miss
        MW->>DB: SELECT tenants + tenant_modules WHERE slug=?
        DB-->>MW: tenant + active modules
        MW->>Redis: SET tenant:{slug} TTL 5min
    end
    MW->>Layout: headers: x-tenant-id, x-tenant-modules
    Layout->>Layout: assemble sidebar from manifest.navItems<br/>for each active module
    Layout-->>Browser: Rendered dashboard with module-aware nav
```

1. At app startup, all `ModuleManifest` objects from `platform/*/manifest.ts` and `verticals/*/index.ts` are registered into `module_registry`.
2. `tenant_modules` records control what is active per tenant.
3. The dashboard layout reads `tenant_modules` for the current tenant (cached in Upstash Redis, 5 min TTL) and assembles:
   - Sidebar nav from `manifest.navItems`
   - Settings tabs from `manifest.settingsTabs`
   - Available API routes (uninstalled module routes return 404)
4. The Module management page in the tenant dashboard and super-admin panel reads `module_registry` to show available modules, and writes to `tenant_modules` to install/uninstall.

> **`module_registry.manifest` must carry `navItems`.** The sidebar is assembled
> from `module_registry.manifest.navItems` — **not** from the in-memory runtime
> manifests. Startup `syncManifestsToDB()` writes the full manifests, but
> `pnpm db:seed` also upserts `module_registry` and will **overwrite** them, so the
> seed's inline manifests (`packages/db/src/seed.ts`) must include the same
> `navItems`. A seed that stores stripped manifests (no `navItems`) silently drops
> every module's sidebar links after the next seed run. The upsert uses
> `set: { manifest: excluded.manifest }` so re-seeding always refreshes the stored
> copy.

---

## Adding a New Module (checklist)

1. Create package folder in `platform/` or `verticals/{vertical}/`
2. Implement `ModuleManifest` in `manifest.ts` (or `index.ts` for verticals)
3. Add Drizzle schema tables in `packages/db/schema/`
4. Run migration
5. Register manifest in `apps/web/lib/modules.ts` (the global module registry list)
6. Add feature flag to `FEATURE_FLAGS` and relevant plan `features` JSONB if gated

The core platform does not change when adding a new module.

