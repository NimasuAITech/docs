# MockUI — Settings Pages

---

## Profile Settings

```
│  Settings / Profile                                                     │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │  Profile                                                        │   │
│  │  ─────────────────────────────────────────────────────────── │   │
│  │                                                                 │   │
│  │  Avatar                                                         │   │
│  │  ┌──────┐                                                       │   │
│  │  │  TT  │  [ Upload Photo ]   [ Remove ]                        │   │
│  │  └──────┘  Max 2MB · JPG, PNG                                   │   │
│  │                                                                 │   │
│  │  Display name                                                   │   │
│  │  [ Taylor Teacher                                   ]           │   │
│  │                                                                 │   │
│  │  Email address                                                  │   │
│  │  teacher@demo.school                   (contact admin to change)│   │
│  │                                                                 │   │
│  │                                         [ Save Profile ]        │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │  Change Password                                                │   │
│  │  ─────────────────────────────────────────────────────────── │   │
│  │                                                                 │   │
│  │  Current password                                               │   │
│  │  [ ••••••••••                                       ]           │   │
│  │                                                                 │   │
│  │  New password                                                   │   │
│  │  [ ••••••••••                                       ]           │   │
│  │                                                                 │   │
│  │  Confirm new password                                           │   │
│  │  [ ••••••••••                                       ]           │   │
│  │                                                                 │   │
│  │                                       [ Update Password ]       │   │
│  └─────────────────────────────────────────────────────────────────┘   │
```

---

## Branding Settings (Admin)

```
│  Settings / Branding                                                    │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │  Branding                                                       │   │
│  │  ─────────────────────────────────────────────────────────── │   │
│  │                                                                 │   │
│  │  Institution name                                               │   │
│  │  [ Demo School                                      ]           │   │
│  │                                                                 │   │
│  │  Logo                                                           │   │
│  │  ┌──────────────────┐                                           │   │
│  │  │   [logo.png]     │  [ Upload Logo ]   [ Remove ]             │   │
│  │  └──────────────────┘  Recommended: 200×60px SVG/PNG            │   │
│  │                                                                 │   │
│  │  Primary color                                                  │   │
│  │  [ #6366f1 ] ████  (Hex value — click to pick)                  │   │
│  │                                                                 │   │
│  │  Custom CSS   (Enterprise)                                      │   │
│  │  [ :root { --radius: 0; }                          ]            │   │
│  │  [                                                  ]            │   │
│  │                                                                 │   │
│  │  Preview:                                                       │   │
│  │  ┌──────────────────────────────────────────────────────────┐  │   │
│  │  │  [Logo]  Demo School                                     │  │   │
│  │  │  [ Button ]  ← shown in your primary color               │  │   │
│  │  └──────────────────────────────────────────────────────────┘  │   │
│  │                                                                 │   │
│  │  [ Preview ]                         [ Save Branding ]          │   │
│  └─────────────────────────────────────────────────────────────────┘   │
```

---

## Billing (Admin)

```
│  Settings / Billing                                                     │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │  Current Plan                                                   │   │
│  │  ─────────────────────────────────────────────────────────── │   │
│  │                                                                 │   │
│  │  Enterprise  ·  $12 / seat / month                              │   │
│  │  28 active seats  →  $336 / month                               │   │
│  │  Next billing date: 01 Sep 2026                                 │   │
│  │                                                                 │   │
│  │  [ Manage Billing → ]  (opens Stripe portal)                    │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │  Available Plans                                                │   │
│  │  ─────────────────────────────────────────────────────────── │   │
│  │                                                                 │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐    │   │
│  │  │  Starter    │  │  Growth     │  │  Enterprise         │    │   │
│  │  │  $29/mo     │  │  $99/mo     │  │  $12/seat/mo  ★     │    │   │
│  │  │  Basic edu  │  │  + AI, Live │  │  + SAML, Reports    │    │   │
│  │  │  [Downgrade]│  │  [Downgrade]│  │  [Current Plan]     │    │   │
│  │  └─────────────┘  └─────────────┘  └─────────────────────┘    │   │
│  └─────────────────────────────────────────────────────────────────┘   │
```

---

## Feature Flags (Admin)

```
│  Settings / Feature Flags                                               │
│  ─────────────────────────────────────────────────────────────────── │
│                                                                         │
│  ┌──────────────────────────────────────────┬──────────┬────────────┐  │
│  │ Flag                                     │ Value    │ Override   │  │
│  ├──────────────────────────────────────────┼──────────┼────────────┤  │
│  │ edu:people                               │ ✓ true   │ (plan)     │  │
│  │ edu:courses                              │ ✓ true   │ (plan)     │  │
│  │ edu:assignments                          │ ✓ true   │ (plan)     │  │
│  │ edu:assessments                          │ ✓ true   │ (plan)     │  │
│  │ edu:live                                 │ ✓ true   │ (plan)     │  │
│  │ edu:messaging                            │ ✓ true   │ (plan)     │  │
│  │ edu:reports                              │ ✓ true   │ (plan)     │  │
│  │ has_ai_features                          │ ✓ true   │ (plan)     │  │
│  │ has_saml                                 │ ✗ false  │ [Enable]   │  │
│  │ has_custom_domain                        │ ✗ false  │ [Enable]   │  │
│  └──────────────────────────────────────────┴──────────┴────────────┘  │
│                                                                         │
│  Note: Platform admin overrides take precedence over these values.     │
```

---

## Danger Zone (Admin)

```
│  Settings                                                               │
│  ─────────────────────────────────────────────────────────────────── │
│  ...                                                                    │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │  Danger Zone                                                    │   │
│  │  ─────────────────────────────────────────────────────────── │   │
│  │                                                                 │   │
│  │  Export Data                                                    │   │
│  │  Download all tenant data as JSON (courses, users, progress).   │   │
│  │  [ Export Data ]                                                │   │
│  │                                                                 │   │
│  │  Delete Tenant                                                  │   │
│  │  This action is permanent and cannot be undone.                 │   │
│  │  [ Delete Tenant ]  ← opens confirmation modal                  │   │
│  └─────────────────────────────────────────────────────────────────┘   │
```

### Delete Tenant Confirmation Modal

```
┌──────────────────────────────────────────────────────────┐
│  Delete Tenant                                        [×] │
├──────────────────────────────────────────────────────────┤
│  ⚠️  This will permanently delete:                        │
│  • All courses and lesson content                        │
│  • All users and their progress data                     │
│  • All files and uploads                                 │
│  • All settings and branding                             │
│                                                          │
│  This action cannot be undone.                           │
│                                                          │
│  Type the tenant slug to confirm:                        │
│  [ demo                                      ]           │
│                                                          │
│  [ Cancel ]                [ Delete Tenant ] ← red btn   │
└──────────────────────────────────────────────────────────┘
```

