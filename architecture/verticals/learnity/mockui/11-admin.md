# MockUI — Admin Portal

---

## Login Page

```
┌───────────────────────────────────────────────────────────┐
│                                                           │
│                [L] Learnity Admin Portal                  │
│                                                           │
│          ┌─────────────────────────────────────┐         │
│          │        Admin Sign In                │         │
│          │                                     │         │
│          │  Admin Secret                       │         │
│          │  [ ••••••••••••••••••••••••      ]  │         │
│          │                                     │         │
│          │  [       Sign In         ]          │         │
│          └─────────────────────────────────────┘         │
│                                                           │
└───────────────────────────────────────────────────────────┘
```

---

## Admin Shell

```
┌──────────────────────────────────────────────────────────────────────┐
│  [L] Learnity Admin                              [☀/🌙]   [Sign Out] │
├──────────────┬───────────────────────────────────────────────────────┤
│              │  PAGE CONTENT                                          │
│  Tenants     │                                                        │
│  Platform    │                                                        │
│    Health    │                                                        │
│    Audit     │                                                        │
│  Settings    │                                                        │
│              │                                                        │
└──────────────┴───────────────────────────────────────────────────────┘
```

---

## Tenants List

```
│  Tenants                                          [ + New Tenant ]     │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  [ Search tenants...                    ]                               │
│                                                                         │
│  ┌─────────────────┬────────┬─────────────┬──────┬─────────┬────────┐  │
│  │ Name            │ Slug   │ Status      │ Plan │ Members │ Created│  │
│  ├─────────────────┼────────┼─────────────┼──────┼─────────┼────────┤  │
│  │ Demo School     │ demo   │ [Active]    │ Ent  │   32    │ Jan 26 │  │
│  │ Springdale High │ spring │ [Active]    │ Grow │   85    │ Mar 26 │  │
│  │ Westside Academy│ west   │ [Trial]     │ Star │    5    │ Aug 26 │  │
│  │ Old Academy     │ old    │ [Suspended] │ Star │   12    │ Jun 25 │  │
│  └─────────────────┴────────┴─────────────┴──────┴─────────┴────────┘  │
│                                                                         │
│  4 tenants total                                                        │
```

---

## New Tenant Wizard — Step 1: Basic Info

```
│  New Tenant                                                             │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ● Step 1: Basic Info    ○ Step 2: Plan    ○ Step 3: Modules           │
│                                                                         │
│  Institution name *                                                     │
│  [ Greenfield Academy                                   ]               │
│                                                                         │
│  Subdomain slug *                                                       │
│  [ greenfield                  ].platform.com                           │
│  ✓ greenfield.platform.com is available                                │
│                                                                         │
│  Status                                                                 │
│  (●) Active    (○) Trial    (○) Suspended                               │
│                                                                         │
│  [ Cancel ]                                         [ Next → ]         │
```

---

## New Tenant Wizard — Step 2: Plan

```
│  New Tenant                                                             │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ✓ Step 1: Basic Info    ● Step 2: Plan    ○ Step 3: Modules           │
│                                                                         │
│  ┌───────────────┐  ┌───────────────┐  ┌─────────────────────────┐    │
│  │  Starter      │  │  Growth       │  │  Enterprise          ★  │    │
│  │  $29/mo       │  │  $99/mo       │  │  $12/seat/mo           │    │
│  │               │  │               │  │                         │    │
│  │  ✓ People     │  │  ✓ People     │  │  ✓ All Growth features  │    │
│  │  ✓ Courses    │  │  ✓ Courses    │  │  ✓ Reports              │    │
│  │  ✗ Assignments│  │  ✓ Assignments│  │  ✓ SAML SSO             │    │
│  │  ✗ Live       │  │  ✓ Live       │  │  ✓ Custom domain        │    │
│  │  ✗ AI         │  │  ✓ AI         │  │  ✓ Custom CSS           │    │
│  │               │  │               │  │  ✓ Advanced analytics   │    │
│  │  [ Select ]   │  │  [ Select ]   │  │  [ Select ]             │    │
│  └───────────────┘  └───────────────┘  └─────────────────────────┘    │
│                                                                         │
│  [ ← Back ]                                         [ Next → ]         │
```

---

## New Tenant Wizard — Step 3: Modules

```
│  New Tenant                                                             │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ✓ Step 1: Basic Info    ✓ Step 2: Plan    ● Step 3: Modules           │
│                                                                         │
│  Platform Modules                                                       │
│  [x] Branding        [x] File Service     [x] Notifications            │
│  [x] AI Gateway      [ ] Payments                                      │
│                                                                         │
│  Education Modules                                                      │
│  [x] edu-people      [x] edu-courses      [x] edu-assignments           │
│  [x] edu-assessments [x] edu-live         [x] edu-messaging             │
│  [x] edu-reports                                                        │
│                                                                         │
│  [ ← Back ]                                  [ Create Tenant ]         │
```

---

## Tenant Detail

```
│  Tenants / Demo School                                                  │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  Demo School (demo)  ·  [Active]  ·  Enterprise                        │
│  http://demo.platform.com  ·  32 members  ·  Created Jan 2026          │
│                                                                         │
│  [ Suspend ]   [ Edit ]                                                 │
│                                                                         │
│  Tabs: [ Overview ] [ Analytics ] [ Modules ] [ Feature Flags ]        │
│        [ Branding ] [ Settings ]                                        │
│                                                                         │
│  ─ Overview ─────────────────────────────────────────────────────────  │
│                                                                         │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐        │
│  │ Members         │  │ Active Courses  │  │ Storage Used    │        │
│  │     32          │  │      4          │  │  2.4 GB / 10GB  │        │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘        │
│                                                                         │
│  Live URL: http://demo.platform.com          [ Open → ]                │
│                                                                         │
│  ─ Danger zone ──────────────────────────────────────────────────────  │
│  [ Suspend Tenant ]  [ Cancel Tenant ]  [ Delete Tenant ]              │
```

---

## Tenant Detail — Analytics Tab

```
│  Tabs: [ Overview ] [→ Analytics ] [ Modules ] [ Feature Flags ] ...   │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐ ┌────┐ │
│  │  Total Events    │ │  Active Users    │ │  Avg Session     │ │Top │ │
│  │  Last 30 days    │ │  Last 7 days     │ │  Minutes/visit   │ │Feat│ │
│  │     1,284        │ │       8          │ │      3.2m        │ │quiz│ │
│  └──────────────────┘ └──────────────────┘ └──────────────────┘ └────┘ │
│                                                                         │
│  Events — last 14 days                                                  │
│  ▁▂▁▃▄▅▃▆▄▅▇▆▅█                                                         │
│  2026-08-10                                        2026-08-23           │
│                                                                         │
│  ┌── Top Pages ──────────────────┐  ┌── Feature Clicks ─────────────┐  │
│  │ /dashboard/courses       248  │  │ quiz-start           82       │  │
│  │ ███████████████████           │  │ ██████████████                │  │
│  │ /dashboard/people        130  │  │ enroll-course        54       │  │
│  │ ████████████              │  │  │ █████████             │  │  │  │
│  │ /dashboard               89   │  │ upload-file          21       │  │
│  │ ████████                  │  │  │ ████                  │  │  │  │
│  └───────────────────────────────┘  └───────────────────────────────┘  │
```

---

## Tenant Detail — Modules Tab

```
│  Tabs: [ Overview ] [→ Modules ] [ Feature Flags ] [ Branding ]        │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ┌──────────────────────────────────────────┬──────────┬────────────┐  │
│  │ Module                                   │ Status   │            │  │
│  ├──────────────────────────────────────────┼──────────┼────────────┤  │
│  │ Branding                                 │ [Active] │ [Uninstall]│  │
│  │ File Service                             │ [Active] │ [Uninstall]│  │
│  │ Notifications                            │ [Active] │ [Uninstall]│  │
│  │ AI Gateway                               │ [Active] │ [Uninstall]│  │
│  │ edu-people                               │ [Active] │ [Uninstall]│  │
│  │ edu-courses                              │ [Active] │ [Uninstall]│  │
│  │ edu-assignments                          │ [Active] │ [Uninstall]│  │
│  │ edu-assessments                          │ [Active] │ [Uninstall]│  │
│  │ edu-live                                 │ [Active] │ [Uninstall]│  │
│  │ edu-messaging                            │ [Active] │ [Uninstall]│  │
│  │ edu-reports                              │ [Active] │ [Uninstall]│  │
│  │ Payments                                 │ —        │ [Install]  │  │
│  └──────────────────────────────────────────┴──────────┴────────────┘  │
```

---

## Tenant Detail — Feature Flags Tab

```
│  Tabs: [ Overview ] [ Modules ] [→ Feature Flags ] [ Branding ]        │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ┌──────────────────────────────────┬────────────┬────────┬──────────┐ │
│  │ Flag                             │ Plan value │ Override│ Active  │ │
│  ├──────────────────────────────────┼────────────┼────────┼──────────┤ │
│  │ edu:people                       │ true       │ —      │ ✓ true  │ │
│  │ edu:reports                      │ true       │ —      │ ✓ true  │ │
│  │ has_saml                         │ true       │ false  │ ✗ false │ │
│  │ has_ai_features                  │ true       │ —      │ ✓ true  │ │
│  │ has_advanced_analytics           │ true       │ —      │ ✓ true  │ │
│  └──────────────────────────────────┴────────────┴────────┴──────────┘ │
│                                                                         │
│  [ + Add Override ]                                                     │
```

---

## Tenant Detail — Branding Tab

```
│  Tabs: [ Overview ] [ Modules ] [ Feature Flags ] [→ Branding ]        │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  Logo                                                                   │
│  ┌────────────────────┐                                                 │
│  │  [demo-logo.png]   │  [ Upload ]   [ Remove ]                       │
│  └────────────────────┘                                                 │
│                                                                         │
│  Primary color     [ #6366f1 ]  ████                                   │
│                                                                         │
│  Custom CSS                                                             │
│  [ :root { --radius: 0; }                               ]               │
│                                                                         │
│                                           [ Save Branding ]             │
```

---

## Platform Health

```
│  Platform Health                               Last checked: just now   │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  Infrastructure                                                         │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │  ● Database (Postgres)     OK  ·  23ms                         │    │
│  │  ● Redis (Upstash)         OK  ·  4ms                          │    │
│  │  ○ R2 Storage              SKIP (stub credentials)             │    │
│  │  ○ Stripe                  SKIP (stub key)                     │    │
│  │  ○ Mux Video               SKIP (stub key)                     │    │
│  │  ○ 100ms Live              SKIP (stub key)                     │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                         │
│  Environment Variables                                                  │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │  DATABASE_URL              ✓ set                               │    │
│  │  BETTER_AUTH_SECRET        ✓ set                               │    │
│  │  PLATFORM_DOMAIN           ✓ set                               │    │
│  │  ADMIN_SECRET              ✓ set                               │    │
│  │  R2_BUCKET                 ✗ missing / stub                    │    │
│  │  STRIPE_SECRET_KEY         ✗ missing / stub                    │    │
│  │  MUX_TOKEN_ID              ✗ missing / stub                    │    │
│  │  HMS_ACCESS_KEY            ✗ missing / stub                    │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                         │
│  Tenants                                                                │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │  Total:  4    Active: 3   Suspended: 1   Trial: 1              │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                         │
│  [ Refresh ]                                                            │
```

---

## Audit Logs

```
│  Audit Logs                                                             │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  [ Filter by action: ▼ All ]  [ Filter by tenant: ▼ All ]              │
│                                                                         │
│  ┌──────────────────┬─────────────────────────┬────────────┬────────┐  │
│  │ Timestamp        │ Action                  │ Target     │ Actor  │  │
│  ├──────────────────┼─────────────────────────┼────────────┼────────┤  │
│  │ 24 Aug 09:12     │ module.install          │ demo       │ admin  │  │
│  │ 24 Aug 09:08     │ tenant.create           │ westside   │ admin  │  │
│  │ 23 Aug 17:33     │ flag.override           │ demo       │ admin  │  │
│  │ 23 Aug 14:02     │ tenant.suspend          │ old        │ admin  │  │
│  └──────────────────┴─────────────────────────┴────────────┴────────┘  │
│                                                                         │
│  Showing 4 of 124   [ < Prev ]  1  2  3  ...  [ Next > ]               │
```

---

## Education Marketing Page (Public)

```
┌──────────────────────────────────────────────────────────────────────┐
│  [L] Learnity                                         [ Sign In ]     │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│     The all-in-one platform for modern schools                       │
│     Courses · Live Classes · Assessments · Reports                   │
│                                                                      │
│                  [ Start Free Trial → ]                              │
│                                                                      │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │  📚 Courses  │  │  🎥 Live     │  │  📊 Reports  │              │
│  │  Build and   │  │  Real-time   │  │  Track every │              │
│  │  publish     │  │  video       │  │  student's   │              │
│  │  courses with│  │  classes     │  │  progress    │              │
│  │  text, PDF,  │  │  integrated  │  │  with rich   │              │
│  │  video, quiz │  │  directly    │  │  analytics   │              │
│  └──────────────┘  └──────────────┘  └──────────────┘              │
│                                                                      │
├────────────────────── Pricing ───────────────────────────────────────┤
│                                                                      │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────────┐  │
│  │  Starter    │  │  Growth     │  │  Enterprise                │  │
│  │  $29/mo     │  │  $99/mo     │  │  $12/seat/mo               │  │
│  │  [ Try Free]│  │  [ Try Free]│  │  [ Contact Sales ]         │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────────┘  │
│                                                                      │
├────────────────────── Start Your Trial ──────────────────────────────┤
│                                                                      │
│  Institution name *       Subdomain *                                │
│  [ Greenfield Academy  ]  [ greenfield    ].learnity.app             │
│                                                                      │
│  Admin email *            Admin name *                               │
│  [ admin@greenfield.edu]  [ Alex Admin    ]                          │
│                                                                      │
│                    [ Create My School → ]                            │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

