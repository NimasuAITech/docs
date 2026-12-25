# E2E Testing with Playwright

## Overview

E2E tests cover critical user journeys from browser to database. They run against the deployed preview environment (or staging) — never against mocked services.

```mermaid
graph LR
    subgraph "Playwright Test"
        Browser["Chromium browser<br/>(Playwright controlled)"]
    end

    subgraph "Target Environment"
        Vercel["Vercel Preview Deploy<br/>(real Next.js)"]
        Neon["Neon Postgres<br/>(staging branch)"]
        Upstash["Upstash Redis"]
        Inngest["Inngest (real functions)"]
    end

    Browser <--> Vercel
    Vercel <--> Neon
    Vercel <--> Upstash
    Vercel <--> Inngest
```

**Key principle**: E2E tests test user journeys, not implementation. If the page does the right thing for the user, the test passes — regardless of how the code works internally.

---

## Setup

### Install

```bash
# Install Playwright (in apps/web or root)
pnpm add -D @playwright/test

# Install browsers
npx playwright install chromium
# For full cross-browser: npx playwright install
```

### `playwright.config.ts`

```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 4 : 2,
  reporter: process.env.CI ? 'github' : 'html',

  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'on-first-retry',
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    // Add more browsers only when required
  ],

  // Start local dev server if PLAYWRIGHT_BASE_URL is not set
  webServer: process.env.PLAYWRIGHT_BASE_URL ? undefined : {
    command: 'pnpm dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
});
```

---

## Folder Structure

```
e2e/
├── fixtures/
│   ├── auth.fixture.ts          # Login helpers for each user type
│   ├── tenant.fixture.ts        # Create/tear down test tenants
│   └── education.fixture.ts     # Create courses, assignments, etc.
├── pages/
│   ├── login.page.ts            # Page Object: login form
│   ├── dashboard.page.ts        # Page Object: tenant dashboard
│   ├── courses.page.ts          # Page Object: course list + builder
│   └── assignments.page.ts      # Page Object: assignment flow
├── platform/
│   ├── auth.e2e.ts              # Sign-in, sign-up, SSO
│   ├── tenant-routing.e2e.ts    # Subdomain routing, 404 on invalid tenant
│   ├── billing.e2e.ts           # Stripe checkout flow
│   └── module-management.e2e.ts # Install/uninstall modules
└── education/
    ├── course-builder.e2e.ts    # Teacher creates + publishes a course
    ├── student-enrollment.e2e.ts # Student enrolls + tracks progress
    ├── assignment-flow.e2e.ts   # Create → submit → grade
    ├── exam-flow.e2e.ts         # Create exam → student takes → auto-grade
    ├── live-class.e2e.ts        # Schedule → join → end session
    └── messaging.e2e.ts        # Send message → real-time delivery
```

---

## Multi-Tenant Test Pattern

Each test suite creates an isolated tenant and tears it down after. This prevents cross-test contamination.

```mermaid
sequenceDiagram
    participant Test
    participant API as Test Setup API<br/>/api/test-helpers/...
    participant DB as Neon (staging)

    Note over Test,DB: beforeAll
    Test->>API: POST /api/test-helpers/tenant {name: "e2e-test-xyz"}
    API->>DB: INSERT tenants, memberships, modules
    API-->>Test: {tenantId, slug, ownerToken, teacherToken, studentToken}

    Note over Test,DB: Test runs
    Test->>Test: Use tokens for authenticated requests
    Test->>Test: Visit http://{slug}.staging.platform.com/...

    Note over Test,DB: afterAll
    Test->>API: DELETE /api/test-helpers/tenant/{tenantId}
    API->>DB: DELETE tenant + all related rows (cascade)
```

### Tenant Fixture

```typescript
// e2e/fixtures/tenant.fixture.ts
import { test as base } from '@playwright/test';

type TenantFixture = {
  tenant: {
    id: string;
    slug: string;
    url: string;          // http://{slug}.platform.com (or localhost equivalent)
    ownerToken: string;
    teacherToken: string;
    studentToken: string;
    guardianToken: string;
  };
};

export const test = base.extend<TenantFixture>({
  tenant: async ({ request }, use) => {
    // Create isolated test tenant via API.
    // Default 'learnity' (education); pass 'quickito' for manufacturing tests.
    // Note: E2E runs against a web server started for ONE vertical (pnpm dev:<id>),
    // so the tenant's vertical must match the running server's VERTICAL_SCHEMA.
    const { tenant } = await request.post('/api/test-helpers/tenant', {
      data: { vertical: 'learnity' },
    }).then(r => r.json());

    await use(tenant);

    // Cleanup
    await request.delete(`/api/test-helpers/tenant/${tenant.id}`);
  },
});

export { expect } from '@playwright/test';
```

---

## Authentication Fixture

```typescript
// e2e/fixtures/auth.fixture.ts
import { Page } from '@playwright/test';

export async function loginAs(
  page: Page,
  token: string,
  tenantUrl: string
) {
  // Use session token directly (bypasses UI login — faster tests)
  await page.goto(`${tenantUrl}/api/test-helpers/set-session?token=${token}`);
  await page.waitForURL(`${tenantUrl}/dashboard`);
}

export async function loginViaUI(
  page: Page,
  email: string,
  password: string,
  tenantUrl: string
) {
  await page.goto(`${tenantUrl}/login`);
  await page.fill('[name=email]', email);
  await page.fill('[name=password]', password);
  await page.click('[type=submit]');
  await page.waitForURL(`${tenantUrl}/dashboard`);
}
```

---

## Page Objects

Page Objects abstract DOM selectors from test logic. Tests read like user stories.

```typescript
// e2e/pages/courses.page.ts
import { Page, expect } from '@playwright/test';

export class CoursesPage {
  constructor(private page: Page) {}

  async goto(tenantUrl: string) {
    await this.page.goto(`${tenantUrl}/courses`);
  }

  async createCourse(title: string) {
    await this.page.click('[data-testid=create-course-btn]');
    await this.page.fill('[data-testid=course-title]', title);
    await this.page.click('[data-testid=save-course-btn]');
    await expect(this.page.locator('[data-testid=course-title-heading]'))
      .toContainText(title);
  }

  async publishCourse() {
    await this.page.click('[data-testid=publish-course-btn]');
    await expect(this.page.locator('[data-testid=course-status]'))
      .toContainText('Published');
  }
}
```

**Rule**: Use `data-testid` attributes for test selectors. Never select by CSS class or text content (both change frequently).

---

## Critical User Journeys

These 30 journeys must always pass before a production deploy:

### Platform (10 journeys)

| # | Journey | Roles |
|---|---|---|
| P1 | New user signs up, creates org, sees dashboard | — |
| P2 | Owner invites member via email, member accepts | owner, member |
| P3 | Owner upgrades plan via Stripe Checkout | owner |
| P4 | Admin installs a module, nav item appears | admin |
| P5 | Admin uninstalls a module, nav item disappears | admin |
| P6 | Tenant branding (logo + color) applies to dashboard | admin |
| P7 | Super-admin can view all tenants | super-admin |
| P8 | Super-admin can impersonate a tenant | super-admin |
| P9 | Suspended tenant sees suspension page | — |
| P10 | Feature flag override enables premium feature | super-admin |

### Education (20 journeys)

| # | Journey | Roles |
|---|---|---|
| E1 | Teacher creates and publishes a course | teacher |
| E2 | Student enrolls in course, sees lessons | student |
| E3 | Student completes a lesson, progress updates | student |
| E4 | Teacher creates assignment with rubric | teacher |
| E5 | Student submits assignment with file | student |
| E6 | Teacher grades submission, student sees grade | teacher, student |
| E7 | Guardian can read announcement, cannot post | guardian |
| E8 | Teacher creates exam with MCQ questions | teacher |
| E9 | Student takes exam within time limit | student |
| E10 | Exam auto-grades MCQ, score visible immediately | student |
| E11 | Teacher schedules live class session | teacher |
| E12 | Teacher joins as host, student joins as guest | teacher, student |
| E13 | Attendance recorded automatically for joining student | student |
| E14 | Session ends, recording processing begins | teacher |
| E15 | Teacher sends message, student sees it in real-time | teacher, student |
| E16 | Student sends DM to teacher | student |
| E17 | Institution admin views class summary report | institution_admin |
| E18 | Student views own progress report | student |
| E19 | Student chatbot answers lesson question | student |
| E20 | AI grading suggestion shown to teacher | teacher |

---

## Running E2E Tests

```bash
# Against local dev server
pnpm test:e2e

# Against staging (CI)
PLAYWRIGHT_BASE_URL=https://staging.platform.com pnpm test:e2e

# Run specific file
pnpm test:e2e e2e/education/course-builder.e2e.ts

# Run with UI (local debugging)
pnpm test:e2e --ui

# Debug single test
pnpm test:e2e --debug e2e/education/course-builder.e2e.ts

# Show last HTML report
npx playwright show-report
```

---

## CI Integration

```mermaid
flowchart TD
    PR["Pull Request"] --> Vercel["Vercel Preview Deploy<br/>(auto, ~2 min)"]
    Vercel --> Ready["Preview URL ready<br/>(Vercel webhook)"]
    Ready --> E2E["GitHub Actions: E2E job<br/>PLAYWRIGHT_BASE_URL=preview URL"]
    E2E --> Playwright["Playwright runs<br/>30 critical journeys<br/>parallel, 4 workers"]
    Playwright --> Gate{All pass?}
    Gate -->|pass| PRGreen["✅ PR ready to merge"]
    Gate -->|fail| PRBlock["❌ PR blocked<br/>Playwright HTML report uploaded<br/>as GitHub Actions artifact"]
```

E2E test artifacts (screenshots, videos, traces) are uploaded on failure:

```yaml
# In .github/workflows/ci.yml
- uses: actions/upload-artifact@v4
  if: failure()
  with:
    name: playwright-report
    path: playwright-report/
    retention-days: 7
```

---

## Test Data Isolation

```mermaid
graph TD
    subgraph "Isolation levels"
        TenantIso["Tenant isolation<br/>Each E2E suite: fresh tenant<br/>Cleaned up in afterAll"]
        BranchIso["DB branch isolation<br/>Staging branch — shared<br/>per-suite cleanup required"]
        RunIso["CI run isolation<br/>Each PR: separate Vercel preview<br/>pointing to staging branch"]
    end

    TenantIso --> Safe["✓ Tests don't interfere<br/>with each other"]
    BranchIso --> Risk["⚠ Long-running tests can<br/>leave stale data — use afterAll cleanup"]
    RunIso --> CI["✓ Multiple PRs can run E2E<br/>simultaneously"]
```

**Test data rules:**
- Prefix all E2E-created resources with `e2e-` (courses, tenants, users)
- Always `afterAll` cleanup — never rely on manual cleanup
- Use unique slugs: `e2e-{testName}-{Date.now()}` to avoid collisions in parallel runs

