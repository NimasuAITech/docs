# Tenant Routing Architecture

## Decision: Subdomain-First

Each tenant is served at `{slug}.platform.com`. Custom domains (`shop.acme.com`) are a premium feature.

Rejected path-based routing (`platform.com/t/{slug}`) because it leaks tenant context into every component and API call — every internal link must include the prefix. Subdomain routing keeps tenant context in the HTTP layer, not the application layer.

---

## DNS and Routing Flow

```mermaid
flowchart LR
    A["User visits<br/>acme.platform.com"] --> B["Cloudflare DNS<br/>*.platform.com → Vercel"]
    C["User visits<br/>shop.acme.com<br/>(custom domain)"] --> D["Cloudflare for SaaS<br/>Auto-provisions TLS<br/>Adds X-Tenant-Domain header"]

    B --> E["Vercel Edge<br/>middleware.ts"]
    D --> E

    E --> F{Subdomain or<br/>X-Tenant-Domain?}
    F -->|Subdomain| G["Extract slug<br/>from hostname"]
    F -->|Custom domain| H["Lookup slug by<br/>custom domain<br/>(Redis cache)"]

    G --> I["resolveTenant(slug)<br/>(Redis cache, 5min TTL)"]
    H --> I

    I --> J{Tenant status?}
    J -->|Not found| K["→ /404"]
    J -->|Suspended| L["→ /suspended"]
    J -->|Active/Trial| M["Set response headers:<br/>x-tenant-id<br/>x-tenant-slug<br/>x-tenant-name<br/>x-tenant-status<br/>x-tenant-modules"]

    M --> N["Next.js Server Components<br/>read tenant from headers"]
```

---

## DNS Setup

```
# Wildcard for all tenant subdomains
*.platform.com  → CNAME → cname.vercel-dns.com

# Root domain
platform.com    → A → Vercel IP

# Custom domain (tenant configures this on their DNS provider)
shop.acme.com   → CNAME → custom.platform.com
```

Cloudflare handles:
- DNS authority for `platform.com`
- **Cloudflare for SaaS** on the `custom.platform.com` hostname
  - Auto-provisions TLS certificates for any CNAME pointing to it
  - Forwards the original hostname in `X-Tenant-Domain` header to the Next.js app

---

## Middleware Pattern

`apps/web/middleware.ts` runs at the Vercel Edge on every request.

### Critical: use `req.headers.get("host")`, not `req.nextUrl.hostname`

`req.nextUrl.hostname` in Next.js Edge middleware always returns the server's bind address (`localhost`), regardless of what the browser sent as the `Host` header. Subdomain detection **must** read `req.headers.get("host")` instead.

### How `PLATFORM_DOMAIN` reaches the Edge

Edge middleware runs in the Vercel Edge runtime, which does not have access to `process.env` values set only in `.env.local` or deployment environment variables at request time. To make `PLATFORM_DOMAIN` available, it is **inlined at build time** via `next.config.mjs`:

```js
// apps/web/next.config.mjs
env: {
  PLATFORM_DOMAIN: process.env.PLATFORM_DOMAIN ?? "localhost:3000",
},
```

This means changing `PLATFORM_DOMAIN` requires a rebuild.

### Subdomain extraction

```typescript
// Strip port from Host header for comparison
const hostHeader = (req.headers.get("host") ?? hostname).split(":")[0]!;

// PLATFORM_DOMAIN inlined at build time (see next.config.mjs)
const platformBaseDomain = PLATFORM_DOMAIN.split(":")[0]!;

if (hostHeader === platformBaseDomain || hostHeader === "127.0.0.1") {
  // Bare root domain — serve SaaS marketing page.
  // Allow ?tenant= query param for quick local testing without DNS.
  tenantSlug = req.nextUrl.searchParams.get("tenant") ?? req.headers.get("x-tenant-slug") ?? null;
} else if (hostHeader.endsWith(`.${platformBaseDomain}`)) {
  // Tenant subdomain: "acme.quickito.app" → slug "acme"
  tenantSlug = hostHeader.slice(0, -(platformBaseDomain.length + 1));
}
```

**Dev** (`PLATFORM_DOMAIN=localhost:3000`): `quickito-demo.localhost:3000` → slug `quickito-demo`.
**Prod** (`PLATFORM_DOMAIN=quickito.app`): `acme.quickito.app` → slug `acme`.

### SaaS marketing vs tenant landing page

Both the SaaS marketing page and each tenant's public landing page are served at path `/`. Next.js App Router cannot have two `page.tsx` files at the same path, so the conflict is resolved in middleware:

- **No tenant slug**: middleware rewrites `/` → `/home` (the SaaS marketing route at `(marketing)/home/page.tsx`). URL stays clean — the browser sees `/`.
- **Tenant slug present**: request passes through to `(tenant-landing)/page.tsx` at `/`, which renders the tenant's branded landing page (or redirects to `/sign-in` if the `landing-page` module is not installed/published).

The SaaS marketing page has **no "Sign in" link** — visitors are not tenant users and have nowhere to sign in. The only CTA is "Start free trial" → `/signup`.

### Full middleware sketch

```typescript
export async function middleware(req: NextRequest) {
  const { pathname, hostname } = req.nextUrl;
  const hostHeader = (req.headers.get("host") ?? hostname).split(":")[0]!;

  // Skip public assets
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) return NextResponse.next();

  let tenantSlug: string | null = null;

  // Custom domain (Cloudflare for SaaS forwarding)
  const tenantDomain = req.headers.get("x-tenant-domain");
  if (tenantDomain) { /* Redis lookup → inject headers */ }

  // Subdomain extraction (generic, works for any PLATFORM_DOMAIN)
  const platformBaseDomain = PLATFORM_DOMAIN.split(":")[0]!;
  if (hostHeader === platformBaseDomain || hostHeader === "127.0.0.1") {
    tenantSlug = req.nextUrl.searchParams.get("tenant") ?? req.headers.get("x-tenant-slug") ?? null;
  } else if (hostHeader.endsWith(`.${platformBaseDomain}`)) {
    tenantSlug = hostHeader.slice(0, -(platformBaseDomain.length + 1));
  }

  if (!tenantSlug) {
    // No tenant — serve SaaS marketing. Rewrite / → /home so both route groups can coexist.
    if (pathname === "/") return NextResponse.rewrite(new URL("/home", req.url));
    return NextResponse.next();
  }

  // Resolve from Redis cache → inject x-tenant-* headers
  // Cache miss → set x-tenant-slug-pending for server component resolution
}
```

Server components and API routes read tenant context from headers — no DB hit per request:

```typescript
// packages/tenant/context.ts
export function getTenantFromHeaders(headers: ReadonlyHeaders): TenantContext {
  return {
    id: headers.get('x-tenant-id')!,
    slug: headers.get('x-tenant-slug')!,
    name: headers.get('x-tenant-name') ?? headers.get('x-tenant-slug')!,
    status: headers.get('x-tenant-status') as TenantStatus,
    activeModules: headers.get('x-tenant-modules')?.split(',') ?? [],
  };
}
```

---

## Caching Strategy

```mermaid
flowchart TD
    Req["Incoming Request"] --> MW["middleware.ts (Edge)"]
    MW --> RCache{"Redis cache hit?<br/>key: tenant:{slug}"}
    RCache -->|HIT| Headers["Inject headers<br/>(zero DB calls)"]
    RCache -->|MISS| DB["Neon Postgres<br/>SELECT tenants + tenant_modules"]
    DB --> SetCache["Redis SET tenant:{slug}<br/>TTL 5min"]
    SetCache --> Headers

    Update["Tenant Updated<br/>(modules installed, status changed)"] --> Inval["Redis DEL tenant:{slug}<br/>(invalidate cache)"]
```

- Tenant slug → tenant record: Upstash Redis, TTL 5 min. Invalidated on tenant update.
- Custom domain → tenant slug: Upstash Redis, TTL 5 min. Invalidated on custom domain change.
- Active modules list per tenant: embedded in tenant cache entry. Invalidated on module install/uninstall.

Zero database hits per request in the hot path.

