# Auth & RBAC Architecture

## Auth: Better Auth (Self-Hosted)

Better Auth stores sessions in your own Postgres database — not a third-party SaaS. This means:
- No per-MAU pricing (vs Clerk's $0.02/MAU)
- Instant session revocation (critical for tenant suspension)
- Session data is queryable for analytics
- Full data ownership and portability

### Configuration

```typescript
// platform/packages/auth/src/server.ts
export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user: users, session: sessions, account: accounts, verification: verifications },
  }),
  emailAndPassword: { enabled: true, requireEmailVerification: false },
  socialProviders: {
    ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET } }
      : {}),
    ...(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET
      ? { github: { clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET } }
      : {}),
  },
  plugins: [
    // Lets native/mobile clients authenticate via `Authorization: Bearer <token>`.
    // Web continues to use cookies unchanged.
    bearer(),
  ],
  advanced: {
    // Multi-tenancy is enforced by our own tenants/memberships tables + withTenant();
    // the drizzle adapter's schema check produces false positives for our mapped
    // snake_case columns (avatar_url, image), so skip it.
    database: { validateSchema: false },
  },
  user: {
    additionalFields: {
      avatarUrl: { type: "string", required: false, fieldName: "avatar_url" },
    },
  },
});
```

> **Multi-tenancy is _not_ done via Better Auth's `organization` plugin.** We used to load it, but
> every request currently maps to exactly one tenant via the subdomain
> ([Tenant Routing](05-tenant-routing.md)), and membership is stored in our own `tenants` +
> `memberships` tables. The organization plugin required a set of tables (`organization`, `member`,
> `invitation`) and a `session.activeOrganizationId` column that we would only be duplicating, so
> it's intentionally omitted. SAML SSO for Enterprise tenants is on the roadmap but not currently
> wired.

---

## Authentication Flow

```mermaid
sequenceDiagram
    participant Browser
    participant Next as Next.js App
    participant BAuth as Better Auth
    participant DB as Neon Postgres
    participant Redis as Upstash Redis

    Browser->>Next: POST /api/auth/sign-in
    Next->>BAuth: signIn(email, password)
    BAuth->>DB: SELECT users WHERE email=?<br/>verify password hash
    DB-->>BAuth: user record
    BAuth->>DB: INSERT sessions {userId, expiresAt}
    DB-->>BAuth: session token
    BAuth-->>Next: Set-Cookie: session_token
    Next-->>Browser: 200 + session cookie

    Note over Browser,Redis: Subsequent authenticated requests

    Browser->>Next: GET /dashboard (cookie: session_token)
    Next->>BAuth: validateSession(token)
    BAuth->>DB: SELECT sessions WHERE token=? AND expiresAt > now()
    DB-->>BAuth: session + user
    BAuth-->>Next: {user, session}
    Next->>Redis: GET tenant:{slug} (for tenant context)
    Redis-->>Next: tenant data
    Next-->>Browser: Rendered dashboard
```

---

## RBAC Model

```mermaid
graph TD
    subgraph "Platform Level"
        SA["super-admin<br/>All tenants, impersonation,<br/>module overrides"]
        OP["operator<br/>Read-only view, no impersonation"]
    end

    subgraph "Tenant Level"
        OW["owner<br/>Billing + settings +<br/>all tenant data"]
        AD["admin<br/>Members + settings +<br/>vertical data (no billing)"]
        ME["member<br/>Vertical access only"]
    end

    subgraph "Vertical Level (Education)"
        IA["institution_admin"]
        TE["teacher"]
        ST["student"]
        GU["guardian"]
        MA["manager"]
    end

    SA --> OW
    OP -.->|read only| OW
    OW --> AD
    AD --> ME
    ME --> IA
    ME --> TE
    ME --> ST
    ME --> GU
    ME --> MA
```

Three-level hierarchy:

```
Platform Role    super-admin, operator
      ↓
Tenant Role      owner → admin → member
      ↓
Vertical Role    (registered by vertical modules via ModuleManifest)
                 e.g. education: institution_admin, teacher, student, guardian, manager
```

### Platform Roles

| Role | Access |
|---|---|
| super-admin | All tenants, all data, impersonation, module overrides |
| operator | Read-only view of all tenants, no impersonation |

### Tenant Roles

| Role | Access |
|---|---|
| owner | Full tenant control: billing, settings, members, all data |
| admin | Members, settings, all vertical data — no billing |
| member | Vertical-level access only (determined by vertical role) |

### Permission Enforcement

```typescript
// platform/platform/_core/rbac/src/index.ts
const PERMISSIONS: RolePermissions = {
  // platform-level roles (mirror the tenant membership.role values)
  "membership:owner":  ["tenant:manage_billing", "tenant:manage_members", "tenant:manage_settings"],
  "membership:admin":  ["tenant:manage_members", "tenant:manage_settings"],
  "membership:member": [],
  // vertical roles (edu-*, qk-*, …) add rows here through their manifest permissions
};

export function requirePermission(user: TenantUser, action: Action): void {
  if (!can(user, action)) {
    throw new ForbiddenError(`Missing permission: ${action}`);
  }
}
```

Every API route calls `requirePermission()` before handling. Vertical modules extend the permission map by registering additional permission keys in their manifest's `permissions` field.

---

## SSO Architecture

```mermaid
flowchart LR
    subgraph "All tenants"
        Google["Google OAuth"]
        GitHub["GitHub OAuth"]
    end

    subgraph "Enterprise tenants (has_saml flag)"
        SAML["SAML IdP<br/>(per-tenant config<br/>stored in DB)"]
    end

    User --> Google
    User --> GitHub

    Google --> BAuth["Better Auth"]
    GitHub --> BAuth

    BAuth --> Session["DB Session<br/>Neon Postgres"]
```

- Social OAuth (Google, GitHub) — available globally to all tenants when their client IDs are set.
- SAML SSO per tenant — **planned** (`has_saml` feature flag reserved), not currently configured.
- Native/mobile clients — the `bearer()` plugin lets Expo apps send `Authorization: Bearer <token>`
  instead of cookies. Web continues to use cookies.

