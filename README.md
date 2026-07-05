# Billow

<div align="center">

---

## Overview

Billow is a full-stack subscription management app with **Web** and **Mobile** clients sharing a single API and database. Track all your recurring subscriptions, get renewal reminders, and analyze spending across currencies.

### Features

| Feature                         | Description                                                       |
| ------------------------------- | ----------------------------------------------------------------- |
| 📊**Dashboard**           | At-a-glance summary of active subscriptions and monthly spend     |
| 💰**Multi-currency**      | CNY, USD, EUR, GBP, JPY, HKD — auto-converted for unified totals |
| 🔔**Renewal reminders**   | Configurable lead-time alerts via push notifications              |
| 📱**Cross-platform sync** | Web and mobile share real-time data through a single API          |
| 🏷️**Categories**        | 10 built-in categories (Work, DevOps, Finance, Media, AI, etc.)   |
| 🌙**Dark mode**           | System / light / dark theme on both platforms                     |
| 🌐**i18n**                | English and Simplified Chinese                                    |
| 📈**Analytics**           | Donut charts, spending trends, category breakdown                 |

---

## Architecture

```
billow/
├── apps/
│   ├── web/                 # Next.js 14 App Router
│   ├── mobile/              # React Native (Expo Router)
│   └── api/                 # Fastify REST API
├── packages/
│   ├── types/               # Shared TypeScript types
│   ├── api-client/          # Unified API client
│   ├── i18n/                # Shared i18n translations
│   └── utils/               # Shared utilities
├── infrastructure/
│   └── db/prisma/           # Prisma schema, migrations, seed
├── docs/                    # API contracts, DB schema docs
└── scripts/                 # i18n check, migration helpers
```

**Data flow:** Mobile / Web → Fastify API (`:4000`) → Prisma → Neon PostgreSQL.
Authentication is handled by **Better Auth** running inside the Web app, proxied through the API.

---

## Tech Stack

| Layer     | Web                      | Mobile                      | API                        |
| --------- | ------------------------ | --------------------------- | -------------------------- |
| Framework | Next.js 14 (App Router)  | Expo SDK 53 (Expo Router)   | Fastify                    |
| Language  | TypeScript               | TypeScript                  | TypeScript                 |
| State     | Zustand + TanStack Query | Zustand + TanStack Query    | —                         |
| Auth      | Better Auth              | Better Auth (via API proxy) | Better Auth                |
| Styling   | Tailwind CSS             | React Native StyleSheet     | —                         |
| Database  | —                       | —                          | Prisma 7 + Neon PostgreSQL |

---

## Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **pnpm** ≥ 8
- **PostgreSQL** — [Neon](https://neon.tech/) (recommended) or any compatible instance

### Install

```bash
git clone git@github.com:Mrzhuo2022/billow.git
cd billow

pnpm install
```

### Configure environment

```bash
cp .env.example .env
# Then edit .env with your DATABASE_URL and secrets
```

Each app also needs its own `.env` — see [Environment Variables](#environment-variables) below.

### Database setup

```bash
pnpm db:generate          # Generate Prisma Client
pnpm db:push              # Push schema to database (dev)
# or
pnpm db:migrate           # Run migrations (production)
pnpm db:seed              # Seed sample data (optional)
```

### Development

```bash
# Start all apps in parallel
pnpm dev

# Or start individually
pnpm --filter @billow/web dev       # Web   → http://localhost:3200
pnpm --filter @billow/api dev       # API   → http://localhost:4000
pnpm --filter @billow/mobile dev    # Mobile → Expo Go / dev build
```

### Build

```bash
pnpm build                          # Build all packages & apps
pnpm --filter @billow/web build     # Web only
```

---

## Environment Variables

Create `.env` files in the repo root and each app directory. See `.env.example` for the template.

| Variable                | Where            | Description                               |
| ----------------------- | ---------------- | ----------------------------------------- |
| `DATABASE_URL`        | Root / API       | PostgreSQL connection string              |
| `BETTER_AUTH_SECRET`  | Root / API / Web | Auth session signing secret               |
| `BETTER_AUTH_URL`     | Root / API / Web | Better Auth base URL                      |
| `WEB_URL`             | Root / API       | Web app URL (for auth proxy)              |
| `CORS_ORIGIN`         | Root / API       | Allowed CORS origin                       |
| `NEXT_PUBLIC_API_URL` | Web              | API URL for client-side requests          |
| `EXPO_PUBLIC_API_URL` | Mobile           | API URL (use LAN IP for physical devices) |

---

## Scripts

| Command              | Description                       |
| -------------------- | --------------------------------- |
| `pnpm dev`         | Start all dev servers in parallel |
| `pnpm build`       | Build all packages and apps       |
| `pnpm lint`        | Run ESLint across the monorepo    |
| `pnpm typecheck`   | Run TypeScript type checking      |
| `pnpm test`        | Run tests                         |
| `pnpm db:generate` | Generate Prisma Client            |
| `pnpm db:push`     | Push schema to database           |
| `pnpm db:migrate`  | Run database migrations           |
| `pnpm db:seed`     | Seed the database                 |
| `pnpm i18n:check`  | Validate i18n key consistency     |

---

## Deployment

### Web → Vercel

1. Connect the GitHub repo to Vercel.
2. Set root directory to `apps/web`.
3. Add environment variables.
4. Deploy — Vercel auto-detects Next.js.

### API → Railway / Fly.io

1. Deploy `apps/api` with `pnpm --filter @billow/api build && node dist/index.js`.
2. Set `DATABASE_URL`, `BETTER_AUTH_SECRET`, and other env vars.

### Mobile → EAS Build

```bash
cd apps/mobile
eas build --platform android
eas build --platform ios
```

---

## Project Conventions

- **TypeScript strict mode** — avoid `any` unless absolutely necessary.
- **Import aliases** — `@billow/*` for shared packages, `@/*` for app-local imports.
- **App boundaries** — never import across apps directly; share through `packages/*`.
- **i18n sync** — run `pnpm i18n:check` after editing locale files.
- **Prisma workflow** — always run `pnpm db:generate` after schema changes.

---

## License

[MIT](LICENSE) © 2025 Evarle
