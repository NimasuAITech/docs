# MockUI — Auth Pages

---

## Sign In

```
┌───────────────────────────────────────────────────────────┐
│                                                           │
│                    [L] Learnity                           │
│                                                           │
│          ┌─────────────────────────────────────┐         │
│          │           Sign in                   │         │
│          │                                     │         │
│          │  Email address                      │         │
│          │  [ user@example.com              ]  │         │
│          │                                     │         │
│          │  Password                           │         │
│          │  [ ••••••••••••                  ]  │         │
│          │                         [Show]      │         │
│          │                                     │         │
│          │  [ Forgot password? ]               │         │
│          │                                     │         │
│          │  [         Sign in          ]       │         │
│          │                                     │         │
│          │  ──────────── or ────────────       │         │
│          │                                     │         │
│          │  Don't have an account? Create one  │         │
│          └─────────────────────────────────────┘         │
│                                                           │
└───────────────────────────────────────────────────────────┘
```

**Validation states:**
```
│  Email address                      │
│  [ invalid-email                 ]  │  ← red border
│  ✗ Please enter a valid email       │  ← error message
```

---

## Sign Up

```
┌───────────────────────────────────────────────────────────┐
│                                                           │
│                    [L] Learnity                           │
│                                                           │
│          ┌─────────────────────────────────────┐         │
│          │        Create an account            │         │
│          │                                     │         │
│          │  First name         Last name        │         │
│          │  [ Alex        ]  [ Admin      ]    │         │
│          │                                     │         │
│          │  Email address                      │         │
│          │  [ alex@example.com              ]  │         │
│          │                                     │         │
│          │  Password  (min 8 characters)       │         │
│          │  [ ••••••••••••                  ]  │         │
│          │                                     │         │
│          │  [       Create account       ]     │         │
│          │                                     │         │
│          │  Already have an account? Sign in   │         │
│          └─────────────────────────────────────┘         │
│                                                           │
└───────────────────────────────────────────────────────────┘
```

---

## Forgot Password

```
┌───────────────────────────────────────────────────────────┐
│                                                           │
│                    [L] Learnity                           │
│                                                           │
│          ┌─────────────────────────────────────┐         │
│          │        Reset your password          │         │
│          │                                     │         │
│          │  Enter your email and we'll send    │         │
│          │  a reset link.                      │         │
│          │                                     │         │
│          │  Email address                      │         │
│          │  [ user@example.com              ]  │         │
│          │                                     │         │
│          │  [      Send reset link       ]     │         │
│          │                                     │         │
│          │  ← Back to sign in                  │         │
│          └─────────────────────────────────────┘         │
│                                                           │
└───────────────────────────────────────────────────────────┘
```

**Success state:**
```
│          │  ✓ Check your inbox                 │
│          │  We sent a link to                  │
│          │  user@example.com                   │
```

