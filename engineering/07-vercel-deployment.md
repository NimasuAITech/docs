# Quickito on Vercel, Neon and Upstash

Vercel Hobby is for non-commercial use only. Use Pro for customers.

## Projects
| Project | Repo | Root directory | Build |
|---|---|---|---|
| Quickito | `quickito` | `apps/web` | from `apps/web/vercel.json` |
| Platform admin | `platform` | `apps/admin` | `cd ../.. && pnpm build` |

Quickito's install step (`scripts/vercel-install.sh`) clones `platform` next to it at the commit in `PLATFORM_REF`.

## Environment variables (Quickito)
`DATABASE_URL` (pooled), `DATABASE_DIRECT_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `PLATFORM_DOMAIN`, `RESEND_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `VERTICAL_SCHEMA=quickito`, `SKIP_ENV_VALIDATION=true`.

Optional: `DEFAULT_TENANT` (single company on `*.vercel.app`), `FEATURE_TIMELINE` (`all` or tenant slugs), `SELLER_STATE_CODE` (GST state code).

The admin app needs `DATABASE_URL`, `VERTICAL_SCHEMA`, the Upstash pair, `ADMIN_SECRET` and `SKIP_ENV_VALIDATION`.

## Domains
Add `example.com` and `*.example.com` to Quickito and use Vercel nameservers. Each tenant is served at `slug.example.com`.

## Database
Migrations run during the Vercel build. Give preview deployments a separate Neon branch.

Seeding is manual, from the `quickito` folder:

```bash
export DATABASE_URL='<neon-direct-url>' DATABASE_DIRECT_URL='<neon-direct-url>'
export VERTICAL_SCHEMA=quickito SKIP_ENV_VALIDATION=true
pnpm --filter @nimasu/qk-db seed
```

The seed mostly inserts missing data and does not refresh existing sample records. It creates demo accounts with known passwords.
