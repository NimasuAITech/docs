# Settings

---

## Profile Settings

**Path:** `/dashboard/settings/profile`

Update your personal information:

- **Display name** — shown in the sidebar and on your course content
- **Avatar** — upload a profile photo (requires File Service module)
- **Email** — your login email (cannot be changed here; contact admin)
- **Password** — change your current password (enter old password + new password twice)

Click **Save** to apply changes.

---

## Branding Settings

> **Who can access:** Institution Admin only. Requires the `branding` module.

**Path:** `/dashboard/settings/branding`

```
┌────────────────────────────────────────────────────┐
│  Branding                                          │
├────────────────────────────────────────────────────┤
│  Institution name:  [ Demo School            ]     │
│                                                    │
│  Logo:              [ Upload Logo ]                │
│                     (current: nimasu-logo.png)     │
│                                                    │
│  Primary color:     [ #6366f1  ████ ]              │
│  (hex value)                                       │
│                                                    │
│  Custom CSS:        [ ............. ]              │
│                     (enterprise only)              │
│                                                    │
│  [ Save Branding ]      [ Preview ]                │
└────────────────────────────────────────────────────┘
```

Changes take effect immediately for all users. The primary color is converted to HSL and injected as a CSS variable (`--primary`) across the entire app.

---

## Billing

> **Who can access:** Institution Admin only.

**Path:** `/dashboard/settings/billing`

Displays your current plan and usage:

| Plan | Price | Seats |
|---|---|---|
| Starter | $29/mo | unlimited users |
| Growth | $99/mo | unlimited users |
| Enterprise | $12/seat/mo | counted by active members |

To upgrade or change your plan, click **Upgrade Plan** — you will be redirected to the Stripe billing portal.

> **In development:** The billing page shows your plan name from the database. Stripe integration requires real API keys in `.env.local`.

---

## Feature Flags

> **Who can access:** Institution Admin only.

**Path:** `/dashboard/settings/feature-flags`

Lists all feature flags and their current state for your tenant. Flags can be toggled here by admins to enable beta features or adjust plan-level capabilities.

> Platform operators can override flags per-tenant from the Admin Portal, which takes precedence over admin toggles here.

---

## Danger Zone

**Path:** `/dashboard/settings` (scroll to bottom)

- **Export data** — download a ZIP of all tenant data (courses, users, progress) in JSON format
- **Delete tenant** — permanently deletes the tenant and all associated data (irreversible; requires typing the tenant slug to confirm)

