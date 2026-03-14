# Project Guidelines

## Architecture
- This is a Turbo + pnpm monorepo with three apps and shared packages.
- App boundaries:
  - `apps/api`: Fastify backend API and DB-facing logic.
  - `apps/web`: Next.js App Router web app.
  - `apps/mobile`: Expo React Native app.
- Shared packages:
  - `@billow/types`, `@billow/api-client`, `@billow/i18n`, `@billow/utils`.
- Database schema and seed live in `infrastructure/db/prisma` and are shared across apps.

## Build and Test
- Install: `pnpm install`
- Dev (all): `pnpm dev`
- Lint: `pnpm lint`
- Typecheck: `pnpm typecheck`
- Test (workspace): `pnpm test`
- Web e2e only: `pnpm --filter @billow/web test:e2e`
- Prisma workflow from repo root:
  - `pnpm db:generate`
  - `pnpm db:migrate` (or `pnpm db:push` for non-migration sync)
  - `pnpm db:seed`

## Conventions
- Use TypeScript strict mode conventions; avoid introducing `any` unless absolutely necessary.
- Use workspace aliases for shared code:
  - `@billow/*` for packages in `packages/*`.
  - App-local alias `@/*` inside app codebases that define it.
- Respect app boundaries:
  - Do not import app internals across apps; share through `packages/*` when needed.
- Follow repository lint behavior:
  - Import ordering is enforced.
  - In `apps/web`, import order is warning level but should still be kept clean.
- For web auth, keep Better Auth model names aligned with current config (`authUser`, `authSession`, `authAccount`, `authVerification`).

## Environment and Ops Notes
- Common required env vars include: `DATABASE_URL`, `API_URL`, `NEXT_PUBLIC_API_URL`, `EXPO_PUBLIC_API_URL`.
- `turbo.json` declares envs used by tasks; avoid introducing undeclared env usage in scripts.
- Local default ports are typically:
  - Web: `3000`
  - API: `4000`

## Pitfalls
- After Prisma schema changes, always run `pnpm db:generate` before expecting TS types to be current.
- If DB commands fail, verify `DATABASE_URL` is visible to the current process.
- Mobile auth/API behavior depends on `EXPO_PUBLIC_API_URL` and dev host resolution; avoid hardcoded host assumptions.
- Keep i18n locale keys synchronized and run `pnpm i18n:check` when editing locale files.

## Useful References
- General setup and scripts: `README.md`
- API contracts: `docs/api/contracts.md`
- DB docs: `docs/database/migrations.md`, `docs/database/schema.md`
