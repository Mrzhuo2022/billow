# AGENTS.md

Workspace guide for ZCode agents working in the Billow monorepo. Read this before editing.

## What is Billow

Full-stack **subscription tracker** with Web + Mobile clients sharing one API and DB. Track recurring subscriptions, multi-currency spend (CNY/USD/EUR/GBP/JPY/HKD), renewal reminders, and analytics.

Turbo + pnpm monorepo (pnpm@8.15.4, Node ≥18). Source of truth for general setup is `README.md`; this file only captures things that are easy to miss.

## Layout

```
apps/
  web/      Next.js (App Router) — port 3200  (@billow/web)
  api/      Fastify REST API — port 4000      (@billow/api)
  mobile/   Expo + Expo Router                (@billow/mobile)
packages/   shared, built with tsup
  types/    api-client/  i18n/  utils/
infrastructure/db/prisma/   shared schema.prisma, migrations, seed
docs/         api/, database/ (contracts + schema docs)
scripts/      check-i18n-keys.js, migrations/
```

Data flow: Mobile / Web → Fastify API (:4000) → Prisma → Neon PostgreSQL.
Auth: **Better Auth** runs inside the web app and is proxied through the API.

## Common commands (run from repo root)

| Task | Command |
| --- | --- |
| Install | `pnpm install` |
| Dev (all apps in parallel) | `pnpm dev` |
| Build all | `pnpm build` |
| Lint | `pnpm lint` (fix: `pnpm lint:fix`) |
| Typecheck | `pnpm typecheck` |
| Tests (vitest) | `pnpm test` |
| Web e2e | `pnpm --filter @billow/web test:e2e` |
| Single app | `pnpm --filter @billow/<app> <script>` |

Per-app dev/build targets exist; e.g. `pnpm --filter @billow/web dev`, `pnpm --filter @billow/api dev`, `pnpm --filter @billow/mobile dev`.

### Prisma (schema lives in `infrastructure/db/prisma`)

- `pnpm db:generate` — regenerate Prisma Client. **Always run after editing `schema.prisma`** or TS types will be stale.
- `pnpm db:push` — push schema to DB (dev).
- `pnpm db:migrate` — create/apply migrations.
- `pnpm db:seed` — seed sample data.

All four are invoked through `@billow/api` with `--schema ../../infrastructure/db/prisma/schema.prisma`. If they fail, check that `DATABASE_URL` is visible to the current process.

### i18n

Locales live in `packages/i18n/src/locales/` (`en.json`, `zh.json`), shared by web and mobile via `@billow/i18n` (`apps/web/i18n/index.ts` is just a re-export). After editing them, run `pnpm i18n:check` — the check fails on missing or extra keys.

## Architecture boundaries (do not violate)

- **Never import app internals across apps.** Share code by adding it to a `packages/*` package and importing via the `@billow/*` alias.
- `@billow/types`, `@billow/api-client`, `@billow/i18n`, `@billow/utils` are the only shared surfaces. Each is built with tsup (`pnpm build`) and consumed via the `*` workspace protocol.
- DB schema, migrations, and seed are **shared** in `infrastructure/db/prisma`. Both `@billow/web` and `@billow/api` point their `prisma.schema` field there — don't duplicate it.
- API routes (`apps/api/src/routes/`) and the web app both talk to the DB via Prisma; the API is the canonical backend for mobile. Keep client/server validation aligned through `@billow/types`.

## Better Auth model names (sensitive)

`apps/web/lib/auth.ts` configures Better Auth with custom Prisma model names: **`authUser`, `authSession`, `authAccount`, `authVerification`**. These must stay aligned with the corresponding `AuthUser/AuthSession/AuthAccount/AuthVerification` models in `schema.prisma`. Do not rename one side without the other.

## Conventions

- **TypeScript strict mode.** Avoid `any` unless absolutely necessary. (ESLint relaxes `no-explicit-any` only inside `apps/web/app/api/**` and `apps/web/lib/notifications/**`.)
- **Imports:** ordered by groups (builtin → external → internal → parent → sibling → index → object → type), blank line between, alphabetized. Enforced as `error` repo-wide; downgraded to `warn` inside `apps/web`. Keep web imports clean anyway.
- **Unused vars** must be prefixed with `_` (configured in `eslint.config.js`).
- **Import aliases:** `@billow/*` for shared packages; `@/*` for app-local imports (defined per-app in each `tsconfig.json`). Web and mobile support `@/*`; API does not.
- **Formatting:** single quotes, trailing comma `all`, semicolons, `printWidth: 100`, 2-space indent (`.prettierrc.json`). Run `pnpm lint:fix` to auto-fix; there is no Git pre-commit hook, so lint/format must be run manually.

## Env vars

Required keys (see `.env.example`): `DATABASE_URL`, `CORS_ORIGIN`, `NEXT_PUBLIC_API_URL`, `WEB_URL`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`. Mobile uses `EXPO_PUBLIC_API_URL` (set to a LAN IP for physical devices — do **not** hardcode localhost). `turbo.json` declares the envs tasks may read; do not introduce undeclared env usage in scripts.

## Gotchas

- **Web dev port is 3200**, not 3000 (set via `next dev --port 3200`). API defaults to 4000.
- On **Windows dev**, `apps/web/next.config.mjs` disables webpack cache to avoid lock issues — don't remove that branch.
- Web is wrapped with `next-pwa`; generated `apps/web/public/sw.js` and `workbox-*.js` are ESLint-ignored and must not be hand-edited.
- Mobile `metro.config.js` sets the project root to `apps/mobile`; run mobile commands from there or via the workspace filter.
- **pnpm is the sole package manager** (`packageManager: pnpm@8.15.4`). `pnpm-lock.yaml` is the only lockfile and is committed; `package-lock.json` is gitignored — don't reintroduce npm lockfiles.

## Before touching sensitive areas, read

- `docs/api/contracts.md` — API contract/OpenAPI generation.
- `docs/database/schema.md` and `docs/database/migrations.md` — DB model and migration notes.
- `apps/web/lib/auth.ts` + `infrastructure/db/prisma/schema.prisma` — auth + data model.
- `.github/copilot-instructions.md` — overlapping agent guidelines (note: it lists Web port as 3000; the actual port is 3200).
