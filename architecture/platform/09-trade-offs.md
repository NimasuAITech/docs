# Key Trade-offs

## Platform-Level Decisions

| Decision | Chose | Gave Up | Revisit When |
|---|---|---|---|
| Tenancy model | Shared schema + RLS | Schema-level isolation | SOC 2 Type II audit or enterprise client demands it |
| Auth | Better Auth (self-hosted) | Clerk's polished hosted UI | Auth becomes a conversion bottleneck AND revenue covers $0.02/MAU |
| AI Gateway | LiteLLM self-hosted on Fly.io | Fully managed (OpenRouter, Portkey) | LiteLLM ops becomes a burden; managed cost is justified |
| Payment providers | Interface + 3 providers | Simpler single-provider setup | Never — the interface adds ~1 day, saves weeks per new provider |
| Full-stack | Next.js API routes | Clean BE/FE separation | Real-time features required at scale (add Ably/Pusher) |
| Background jobs | Inngest | Self-hosted BullMQ + Redis | Inngest cost > $500/mo (tens of thousands of jobs/day) |
| Hosting | Vercel | Cost efficiency at scale | Bandwidth/function costs > $500/mo |
| Module registry | Runtime installable | Simpler code-only registration | This IS the right approach; don't simplify it |
| ORM | Drizzle | Prisma Studio, larger community | Never — Drizzle scales fine |
| Sessions | DB sessions (Better Auth) | Stateless JWTs | Never — session revocation on tenant suspend requires DB sessions |

---

## Decision: Tenancy Model

```mermaid
flowchart LR
    subgraph "Chose: Shared Schema + RLS"
        direction TB
        SS["One named schema per vertical<br/>(tenants share it)<br/>tenant_id on every table<br/>RLS policy isolates rows"]
        SS --> Pro1["✓ One migration run<br/>✓ Zero orchestration<br/>✓ Neon scales to zero<br/>✓ Viable for solo dev"]
        SS --> Con1["✗ Not SOC 2 / schema isolation<br/>✗ Large tenants share I/O<br/>✗ Single DB = single outage"]
    end

    subgraph "Rejected: Schema-per-tenant"
        SP["Separate Postgres schema<br/>per tenant<br/>(e.g. tenant_acme.courses)"]
        SP --> Pro2["✓ Strong data isolation<br/>✓ Enterprise compliance story"]
        SP --> Con2["✗ Migration across N schemas<br/>requires orchestration infra<br/>✗ Not viable for solo dev"]
    end
```

---

## Why Not These Alternatives

**Why not Prisma?**
Slower query performance; Prisma Client is a heavy runtime abstraction that makes multi-tenant RLS awkward; generates less predictable SQL; requires a separate `prisma generate` step after schema changes.

**Why not Clerk?**
At 500 tenants × 10 MAU = 5,000 MAU × $0.02 = $100/month just for auth. At scale this compounds significantly. Better Auth costs $0 at any scale and gives full data ownership.

**Why not schema-per-tenant?**
Running migrations across N tenant schemas requires building and maintaining a migration orchestration system — a significant ongoing burden for one developer. Revisit only when a specific enterprise client demands it for compliance.

**Why not JWT (stateless) sessions?**
The "revoke immediately on tenant suspension" requirement alone disqualifies stateless JWTs. Adding a revocation list recreates sessions anyway.

**Why not Supabase?**
Supabase bundles auth (which we replace with Better Auth), storage (which we replace with R2 + Cloudflare Images), and an opinionated realtime system. Using it would couple the architecture to Supabase's abstractions in ways that are hard to unpick.

**Why not self-hosted Jitsi for live classes?**
Infrastructure to manage, no TypeScript SDK, limited recording support. 100ms provides the same WebRTC quality with zero ops, a first-class TypeScript SDK, and native recording.

---

## Cost Pressure Points

| Cost | Trigger | Mitigation |
|---|---|---|
| Vercel bandwidth | High media traffic (video previews) | Serve video from Mux/R2 directly, not through Vercel |
| Mux video | Many hours of content | Enforce per-tenant video storage limits in file service |
| 100ms live | Long/frequent sessions | Enforce per-tenant monthly minute caps |
| Inngest | High job volume | Batch Stripe usage reports; consolidate cron jobs |
| Ably | High message volume | Use DB polling for low-frequency channels; only Ably for high-frequency real-time |

