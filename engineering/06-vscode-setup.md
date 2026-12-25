# VS Code Setup

Development spans **two repos**: `platform` (shared `@nimasu/*` packages + platform modules +
`apps/admin`) and a **vertical** repo (`learnity`, `quickito`, or your own), which owns its
`apps/web` (and, for learnity, its own `apps/mobile` + `packages/api-client`). They must be
checked out as **siblings** so the vertical's `file:../platform` links resolve:

```
NimasuMultiVentures/
├── platform/
├── learnity/          (or quickito / your vertical)
└── ...
```

VS Code handles this with a **multi-root workspace** — one window showing both repos, each
with its own `.vscode/` configs, terminals, and go-to-definition across the `file:` link.

---

## Open the multi-root workspace

Each vertical repo ships a committed `<id>.code-workspace` that adds itself **and**
`../platform` as folders:

```bash
# Clone platform + a vertical as siblings
git clone <platform-url> platform
git clone <learnity-url> learnity

# Open the multi-root workspace (opens learnity + platform together)
code learnity/learnity.code-workspace
```

VS Code will prompt **"Do you want to install the recommended extensions?"** → **Install All**.
It will also prompt to use the workspace TypeScript SDK → **Allow**.

> Prefer a single repo? You can still `code platform` or `code learnity` on its own — each
> repo has its own `.vscode/`. But go-to-definition into platform source only works when
> `platform` is a folder in the window, so the `.code-workspace` is recommended for vertical work.

### Building a custom combo manually

To open, say, platform + two verticals at once: open any folder, then **File → Add Folder to
Workspace…** for each repo, and **File → Save Workspace As…** to persist it.

---

## What's Pre-Configured

**Platform repo** (`platform/.vscode/`):

| File | What it does |
|---|---|
| `extensions.json` | Extension recommendations |
| `settings.json` | Format on save, ESLint auto-fix, Tailwind class regex, workspace TS SDK, ESLint working dirs for `packages/*` + `platform/*` |
| `launch.json` | Debug: `apps/admin`, Vitest (all / current file) |
| `tasks.json` | `⌘⇧B` tasks: `build:shared`, `dev:admin`, `db:up`, `typecheck`, `lint`, `test` |

**Each vertical repo** (`learnity/.vscode/`, etc.):

| File | What it does |
|---|---|
| `extensions.json` | Same recommendations |
| `settings.json` | Same, with ESLint working dirs for `src/*` + `src/modules/*` + `src/db` + `apps/*` |
| `launch.json` | Debug: `<Vertical> apps/web — Next.js Dev` (`localhost:3000`) |
| `tasks.json` | `build:shared (../platform)`, `dev` (default build task), `build`, `typecheck`, `migrate`, `db:generate`, `db:seed`, `db:studio`; learnity also has `dev:mobile` |
| `<id>.code-workspace` | Multi-root workspace file (this repo + `../platform`) |

---

## Recommended Extensions

Defined in each repo's `.vscode/extensions.json`:

| Extension | ID | Purpose |
|---|---|---|
| ESLint | `dbaeumer.vscode-eslint` | Inline lint errors as you type |
| Prettier | `esbenp.prettier-vscode` | Auto-format on save |
| Tailwind CSS IntelliSense | `bradlc.vscode-tailwindcss` | Class autocomplete + docs on hover |
| Drizzle | `Drizzle.drizzle-vscode` | SQL schema syntax highlighting |
| TypeScript (built-in) | bundled | Go-to-definition, type errors |
| GitLens | `eamodio.gitlens` | Inline blame, history per line |
| Turbo Console Log | `ChakrabortyHritik.turbo-console-log` | Fast `console.log` insertion |
| DotENV | `mikestead.dotenv` | `.env.local` syntax highlighting |
| MDX | `unifiedjs.vscode-mdx` | React in Markdown files |
| Path IntelliSense | `christian-kohler.path-intellisense` | Autocomplete `import` paths |

### Install via CLI

```bash
code --install-extension dbaeumer.vscode-eslint
code --install-extension esbenp.prettier-vscode
code --install-extension bradlc.vscode-tailwindcss
code --install-extension Drizzle.drizzle-vscode
code --install-extension eamodio.gitlens
code --install-extension mikestead.dotenv
```

---

## First-time setup from inside VS Code

With the multi-root workspace open, use the terminal (`` ⌃` ``) — note each command runs in a
**specific folder** (VS Code opens the terminal in the folder you pick from the dropdown, or
`cd` explicitly):

```bash
# 1) platform: install + build the shared packages, start Postgres
cd platform
pnpm install
pnpm build:shared            # or run the "build:shared" task
pnpm db:up                   # docker Postgres (nimasu:nimasu@localhost:5432/nimasu)

# 2) vertical: install (links platform via file: overrides), migrate, seed, run
cd ../learnity
pnpm install
pnpm migrate && pnpm db:seed
pnpm dev                     # or the "dev" task / the apps/web launch config → :3000
```

Run the admin portal from the platform folder: `pnpm dev:admin` (→ `localhost:3001`).

---

## Run & Debug

Open **Run & Debug** (`⌘⇧D`) and pick the folder's config from the dropdown:

| Folder | Launch config | What it starts |
|---|---|---|
| vertical | `<Vertical> apps/web — Next.js Dev` | Tenant app on `localhost:3000` |
| platform | `apps/admin — Next.js Dev` | Admin portal on `localhost:3001` |
| learnity | `apps/mobile — Expo Dev` | Expo Metro on `localhost:8081` |
| platform | `Vitest — All Unit Tests` | Full test suite |
| platform | `Vitest — Current File` | Tests for the open file |

---

## Tasks (`⌘⇧B`)

Tasks are per-folder — the Run Task menu groups them by workspace folder.

**Vertical repo:**

| Task | Command | Notes |
|---|---|---|
| `dev` | `pnpm dev` | default build task; this vertical's apps/web on :3000 |
| `build` | `pnpm build` | `next build` (run `build:shared` in platform first) |
| `build:shared (../platform)` | `pnpm build:shared` | rebuild the platform `dist/` this vertical consumes (learnity also builds `@nimasu/api-client` locally) |
| `typecheck` | `pnpm typecheck` | `pnpm -r typecheck` across the vertical's workspace |
| `migrate` | `pnpm migrate` | apply this vertical's own migrations |
| `db:generate` | `pnpm db:generate` | drizzle-kit generate for this vertical's schema |
| `db:seed` | `pnpm db:seed` | seed this vertical's demo tenant |
| `db:studio` | `pnpm db:studio` | drizzle-kit studio for this vertical (https://local.drizzle.studio) |
| `dev:mobile` | `pnpm dev:mobile` | (learnity only) Expo Metro on :8081 |

**Platform repo:**

| Task | Command |
|---|---|
| `build:shared` | `pnpm build:shared` |
| `dev:admin` | `pnpm dev:admin` |
| `db:up` | `pnpm db:up` |
| `typecheck` / `lint` / `test` | `pnpm typecheck` / `pnpm lint` / `pnpm test` |

---

## Go-to-Definition across repos

Each repo's root `tsconfig.json` references its own packages. With the multi-root workspace
open (vertical + `platform`), clicking a `@nimasu/*` type resolves as follows:

- **Platform packages** (`@nimasu/db-core`, `@nimasu/types`, `@nimasu/ui`, …) resolve to
  `platform/`'s source via the `file:` link that `pnpm install` created in the vertical's
  `node_modules`. Having `platform` open as a workspace folder lets you edit that source in the
  same window.
- **The vertical's own packages** (`@nimasu/edu-*`, `@nimasu/edu-db`, the aggregator) resolve to
  `src/modules/*` / `src/db` / `src/` in the vertical folder.

Vertical repo `tsconfig.json` references (example — `learnity`):

```json
{
  "files": [],
  "references": [
    { "path": "apps/web" },
    { "path": "src" },
    { "path": "src/db" },
    { "path": "src/modules/edu-shared" },
    { "path": "src/modules/edu-people" },
    { "path": "src/modules/edu-courses" }
  ]
}
```

Platform repo `tsconfig.json` references `apps/admin` + `packages/*` only (no `apps/web`, no
vertical packages).

---

## Understanding the Workspace Layout

**Platform folder:**

| Folder | What it contains |
|---|---|
| `apps/admin/app/` | Admin portal pages (protected) + `/learnity-marketing` + `/quickito-marketing` (public) |
| `packages/ui/src/components/` | Shared UI components (`DocumentPdfButton`, cards, …) |
| `packages/db-core/src/schema/` | Platform (base) Drizzle tables + `createTenantDb` client factory |
| `platform/_core/tenant/src/` | `createTenant`, `suspendTenant`, cache invalidation |
| `platform/_core/registry/src/` | `installModule`, `getRegisteredModules`, module registry |

**Vertical folder** (example — `learnity`):

| Folder | What it contains |
|---|---|
| `apps/web/app/(dashboard)/dashboard/` | This vertical's dashboard pages (owned, committed) |
| `apps/web/app/api/` | This vertical's API routes |
| `apps/web/lib/active-vertical.ts` | Wires the vertical's modules + nav gating |
| `apps/web/lib/active-db.ts` | Re-exports the vertical's typed db client |
| `src/index.ts` | The vertical aggregator (`@nimasu/learnity`) |
| `src/modules/edu-shared/src/` | `can()` permission function (single source of truth) |
| `src/modules/edu-courses/src/ui/` | Course page components |
| `src/db/src/schema/` | This vertical's Drizzle tables (`@nimasu/edu-db`) |

---

## Useful Keyboard Shortcuts

| Action | Shortcut |
|---|---|
| Go to file | `⌘P` |
| Go to symbol in workspace | `⌘T` |
| Go to definition | `F12` |
| Find all references | `⇧F12` |
| Rename symbol | `F2` |
| Toggle terminal | `` ⌃` `` |
| Run task | `⌘⇧B` |
| Format document | `⌥⇧F` |
| Open problems panel | `⌘⇧M` |

