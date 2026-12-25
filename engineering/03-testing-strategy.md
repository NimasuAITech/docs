# Testing Strategy

## Test Pyramid

```mermaid
graph TD
    subgraph Pyramid["Test Pyramid"]
        E2E["E2E Tests<br/>Playwright<br/>~30 critical user journeys<br/>Slowest, highest confidence"]
        Integration["Integration Tests<br/>Vitest + real DB (Neon branch)<br/>~80 API route + service tests<br/>Medium speed"]
        Unit["Unit Tests<br/>Vitest<br/>~200 logic + utility tests<br/>Fast, isolated"]
    end

    Unit -->|foundation| Integration
    Integration -->|foundation| E2E

    style E2E fill:#f8d7da
    style Integration fill:#fff3cd
    style Unit fill:#d4edda
```

| Layer | Tool | What it tests | When it runs |
|---|---|---|---|
| Unit | Vitest | Pure functions, permission logic, data transforms | On every save (watch mode), pre-commit |
| Integration | Vitest + Neon test branch | API route handlers, service functions with real DB | PR CI |
| E2E | Playwright | Full user journeys in browser | PR CI (against preview deploy) |

**Coverage target**: 80% on `edu-shared/permissions.ts` and `packages/db/` before Phase 1 merges. No blanket coverage target elsewhere — test what matters.

---

## Unit Tests (Vitest)

### What to unit test

- `verticals/learnity/edu-shared/permissions.ts` — `can()` function, all role × action combinations
- `platform/feature-flags/evaluate.ts` — three-tier flag evaluation logic
- `platform/payments/webhooks.ts` — `normalizeWebhookEvent()` per provider
- `platform/file-service/quota.ts` — storage quota calculation
- `platform/ai-gateway/metering.ts` — cost calculation, cap enforcement logic
- Any pure function in `packages/types/` or utility files

### Structure

```
packages/
└── db/
    └── __tests__/
        └── withTenant.test.ts

platform/
├── feature-flags/
│   └── __tests__/
│       └── evaluate.test.ts
└── ai-gateway/
    └── __tests__/
        └── metering.test.ts

verticals/learnity/
└── edu-shared/
    └── __tests__/
        └── permissions.test.ts    ← Most important file to test
```

### Example: Permission Unit Test

```typescript
// verticals/learnity/edu-shared/__tests__/permissions.test.ts
import { describe, it, expect } from 'vitest';
import { can } from '../permissions';

describe('can() — edu-assignments', () => {
  it('teacher can grade submission in own course', () => {
    const teacher = { id: 'u1', eduRoles: ['teacher'] };
    const submission = { courseCreatedBy: 'u1', tenantId: 't1' };
    expect(can(teacher, 'assignment:grade', submission)).toBe(true);
  });

  it('teacher cannot grade submission in another teacher\'s course', () => {
    const teacher = { id: 'u1', eduRoles: ['teacher'] };
    const submission = { courseCreatedBy: 'u2', tenantId: 't1' };
    expect(can(teacher, 'assignment:grade', submission)).toBe(false);
  });

  it('guardian cannot post messages', () => {
    const guardian = { id: 'u1', eduRoles: ['guardian'] };
    const channel = { type: 'discussion', tenantId: 't1' };
    expect(can(guardian, 'message:send', channel)).toBe(false);
  });

  it('student can only submit own assignments', () => {
    const student = { id: 'u1', eduRoles: ['student'] };
    const ownAssignment = { enrolledStudents: ['u1'] };
    const otherAssignment = { enrolledStudents: ['u2'] };
    expect(can(student, 'assignment:submit', ownAssignment)).toBe(true);
    expect(can(student, 'assignment:submit', otherAssignment)).toBe(false);
  });
});
```

### Running Unit Tests

```bash
pnpm test              # run once
pnpm test --watch      # watch mode
pnpm test --coverage   # with coverage report
pnpm --filter=@edu/shared test    # single package only
```

---

## Integration Tests (Vitest + Real DB)

Integration tests hit a real Neon test branch — not mocks. This ensures RLS policies, migration state, and Drizzle queries are correct.

### Test Database Setup

```mermaid
sequenceDiagram
    participant CI
    participant Neon

    CI->>Neon: Create test branch from staging<br/>neonctl branches create test/{run-id}
    CI->>CI: DATABASE_URL = test branch connection string
    CI->>CI: pnpm vertical:migrate &lt;id&gt; (per vertical, test branch)
    CI->>CI: pnpm test:integration (Vitest)
    CI->>Neon: Delete test branch
    Note over CI,Neon: Each CI run gets an isolated DB branch<br/>no shared state between runs
```

### What to integration test

- Every API route handler (success + error cases)
- `withTenant()` isolation — ensure tenant A cannot read tenant B's data
- RLS policy correctness — direct Postgres queries confirming rows are filtered
- Inngest function steps (use `InngestTestEngine` for step isolation)
- File service quota enforcement

### Example: Tenant Isolation Integration Test

```typescript
// packages/db/__tests__/tenant-isolation.test.ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { db, withTenant } from '../client';
import { eduCourses } from '../schema/learnity';

describe('withTenant() RLS isolation', () => {
  let tenantA: string, tenantB: string;

  beforeAll(async () => {
    tenantA = await createTestTenant('tenant-a');
    tenantB = await createTestTenant('tenant-b');
    await withTenant(tenantA, () =>
      db.insert(eduCourses).values({ tenantId: tenantA, title: 'Course A' })
    );
  });

  it('tenant B cannot see tenant A courses', async () => {
    const courses = await withTenant(tenantB, () =>
      db.select().from(eduCourses)
    );
    expect(courses).toHaveLength(0);
  });

  it('tenant A can see only own courses', async () => {
    const courses = await withTenant(tenantA, () =>
      db.select().from(eduCourses)
    );
    expect(courses).toHaveLength(1);
    expect(courses[0].title).toBe('Course A');
  });

  afterAll(async () => {
    await deleteTestTenant(tenantA);
    await deleteTestTenant(tenantB);
  });
});
```

### Running Integration Tests

```bash
pnpm test:integration                    # all integration tests
pnpm test:integration --filter=db        # only DB tests
DATABASE_URL=<test-branch-url> pnpm test:integration
```

---

## Mocking Strategy

```mermaid
graph TD
    subgraph "Always real (no mocks)"
        DB["Neon Postgres<br/>(test branch)"]
        DrizzleORM["Drizzle ORM"]
        RLS["RLS policies"]
    end

    subgraph "Mocked in unit tests"
        ExternalAPIs["External APIs:<br/>Stripe, Ably, 100ms,<br/>Resend, Mux"]
        LiteLLM["LiteLLM / AI calls"]
        Redis["Upstash Redis<br/>(in-memory mock)"]
    end

    subgraph "Real in integration tests"
        Redis2["Upstash Redis<br/>(local emulator or real)"]
    end
```

**Rules:**
- Never mock the database — that's the most important thing to get right
- Mock external APIs in unit tests (Stripe, Ably, 100ms, Resend, Mux, LiteLLM)
- Use MSW (Mock Service Worker) or `vi.mock()` for external HTTP calls in unit tests
- Integration tests can use real Upstash Redis or the `@upstash/redis/testing` mock

### Mocking External Services

```typescript
// tests/mocks/stripe.ts
import { vi } from 'vitest';

export const mockStripe = {
  customers: { create: vi.fn().mockResolvedValue({ id: 'cus_test' }) },
  subscriptions: { create: vi.fn().mockResolvedValue({ id: 'sub_test', status: 'active' }) },
  checkout: { sessions: { create: vi.fn().mockResolvedValue({ url: 'https://checkout.stripe.com/test' }) } },
};

vi.mock('stripe', () => ({ default: vi.fn(() => mockStripe) }));
```

---

## Test Configuration

### `vitest.config.ts` (root)

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['**/__tests__/**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/*.e2e.ts'],
    setupFiles: ['./tests/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: [
        'verticals/learnity/edu-shared/**',
        'platform/feature-flags/**',
        'platform/payments/webhooks.ts',
        'packages/db/**',
      ],
      thresholds: {
        'verticals/learnity/edu-shared/permissions.ts': { lines: 80 },
      },
    },
  },
});
```

---

## What NOT to Test

- UI rendering details (test user journeys in E2E, not component snapshots)
- Third-party library internals (Drizzle, Better Auth — they test themselves)
- Database migration files (test the schema state, not the migration SQL)
- Error messages verbatim (they change; test that an error was thrown)
- Implementation details that may be refactored (test the public API of a function)

