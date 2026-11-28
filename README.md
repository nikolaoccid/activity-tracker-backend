# Activity Tracker API

REST API of Activity Tracker: a small system for recording which children attend which activities, school year by school year, with the clubs that run the activities, purchase requests that an admin approves, statistics, and an Excel export. Built for a Croatian NGO; in production since 2023.

The web client is the `activity-tracker-frontend` repository; it generates its API client from [`docs/openapi.json`](docs/openapi.json). The e2e suite validates every JSON response against it (`test/support/contract.ts`).

## Features

- School years, categories, clubs (project associates), activities, children (project users)
- Enrolment of a child in a school year, and attendance of activities within that year (an activity must run in the child's school year)
- Purchase requests per child, approved or rejected by an admin
- Statistics per school year (clubs and attendees per category, children by age group, gender, status, estimated and real project value)
- Excel export of every child, enrolment and attendance, one sheet per school year
- JWT authentication, roles (`admin`, `standard-user`), every route authenticated by default

## Architecture

One modular monolith, one Nest module per domain. A module exposes only its service; controllers, repositories and request DTOs stay private. `common/` holds infrastructure and knows no domain. Both rules are checked by `npm run deps:check`.

```mermaid
flowchart LR
  client[Web client] -->|HTTPS, Bearer JWT| http

  subgraph api[NestJS application]
    http[helmet, CORS, throttler, request id, validation] --> guards[Auth guard, roles guard]
    guards --> controllers[Controllers]
    controllers --> services[Domain services]
    services --> domain[domain/: pure rules]
    services --> orm[TypeORM entities]
    filter[One exception filter] -.- controllers
  end

  orm --> db[(PostgreSQL)]
  migrations[Versioned migrations] --> db
```

```text
src/
  common/          config, database, errors, health, logging, pagination, serialization, security
  auth/            login, token, global guards, @Roles, @CurrentUser
  users/           accounts
  school-year/ category/ project-associate/ project-user/ activity/
  student-on-school-year/ student-on-activity/ user-request/
  statistics/ export/   read-only reports over the other modules' tables
  migrations/      baseline of the schema, then additive changes
```

Each domain module has `controller`, `service`, `dto/` (request and response classes), `domain/` (pure rules, errors, enums) and `entities/`.

### Data model

```mermaid
erDiagram
  USER {
    int id PK
    string email UK
    string role "admin | standard-user"
  }
  SCHOOL_YEAR ||--o{ ACTIVITY : "runs in"
  SCHOOL_YEAR ||--o{ STUDENT_ON_SCHOOL_YEAR : "enrols"
  CATEGORY ||--o{ PROJECT_ASSOCIATE : groups
  PROJECT_ASSOCIATE ||--o{ ACTIVITY : offers
  PROJECT_USER ||--o{ STUDENT_ON_SCHOOL_YEAR : "is enrolled"
  STUDENT_ON_SCHOOL_YEAR ||--o{ STUDENT_ON_ACTIVITY : attends
  ACTIVITY ||--o{ STUDENT_ON_ACTIVITY : "is attended"
  STUDENT_ON_SCHOOL_YEAR ||--o{ USER_REQUEST : "asks for"
  STUDENT_ON_ACTIVITY |o--o{ USER_REQUEST : "for"
```

`PROJECT_USER` is a child; `STUDENT_ON_SCHOOL_YEAR` is that child's enrolment in one school year (unique per child and year); `STUDENT_ON_ACTIVITY` is the child attending one activity of that year.

## Run it locally

Node 20 or newer. No Docker needed: PostgreSQL runs embedded.

```bash
npm install
npm run dev          # starts the embedded database, seeds demo data, starts the API with reload
```

The API is on http://localhost:3001, interactive API docs (Swagger UI) at `/`. Sign in with `demo@example.com` / `demo1234` (fictional data, created by `npm run seed`).

| Command | What it does |
|---|---|
| `npm run db:up` / `db:down` / `db:reset` | Embedded PostgreSQL on port 54320, data in `.pgdata/` (git-ignored) |
| `npm run seed` | Fictional English demo data. Safe to repeat (`-- --reset` starts over). Refuses `NODE_ENV=production` |
| `npm run start:dev` | API with reload; needs the variables below (copy `.env.example` to `.env`) |
| `npm run openapi` | Regenerates `docs/openapi.json` |
| `npm run migration:run` / `migration:revert` | Run migrations by hand (the API also runs pending ones at start) |
| `npm run smoke` | Builds, boots `node dist/main` on a throw-away database and drives the main flows over HTTP |

Accounts are created by an admin (`POST /users`) and always start as standard users. The first admin comes from the seed, or from `ADMIN_PASSWORD=... npm run create-admin -- <email> <name>` (creates the account, or promotes an existing one).

## Configuration

Read once at start and validated; the process exits with a list of what is wrong. Variables can come from the environment, `.env` or `envs/.env.<ENV_NAME>`.

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_HOST`, `DATABASE_NAME`, `DATABASE_USERNAME`, `DATABASE_PASSWORD` | required | PostgreSQL connection |
| `DATABASE_PORT` | `5432` | |
| `DATABASE_DISABLE_SSL` | `false` | `true` for a database without TLS (local) |
| `DATABASE_POOL_SIZE` | `10` | Connection pool size |
| `DATABASE_STATEMENT_TIMEOUT_MS` | `30000` | Per-statement timeout |
| `DATABASE_RUN_MIGRATIONS` | `true` | Run pending migrations at start |
| `JWT_SECRET` | required | At least 16 characters |
| `JWT_EXPIRES_IN` | `30d` | Lifetime of issued tokens |
| `PORT` | `3001` | |
| `CORS_ORIGINS` | `http://localhost:5173` | Comma-separated browser origins |
| `TRUST_PROXY` | `false` | `true` behind a reverse proxy, so rate limits see the client address |
| `THROTTLE_LIMIT`, `THROTTLE_TTL_SECONDS` | `300`, `60` | Requests per client and window (login has its own limit of 10 a minute) |
| `LOG_LEVEL` | `info` | pino level |
| `SHUTDOWN_DELAY_MS` | `0` | Wait between "not ready" and closing the server on SIGTERM |
| `NODE_ENV` | `development` | |

## API conventions

- **Auth.** `POST /auth/login/jwt` returns a bearer token. Every other route needs one, except `/health/*`. Routes are admin-only unless marked otherwise (`GET /users/me` is open to every role).
- **Errors.** One body for every failure: `{ code, message, details?, requestId }`. `code` is stable (`validation_failed`, `activity_not_found`, `school_year_mismatch`, `conflict`, `too_many_requests`, ...). `requestId` is also the `X-Request-Id` response header; send your own header to trace a call.
- **Validation.** Unknown properties are rejected with 400; ids in update bodies are ignored.
- **Lists.** Search screens take `?query=&page=&limit=` (limit at most 100) and answer `{ items, meta }`. Plain lists answer an array, capped at 5000 rows; add `?limit=` (at most 500) and `?cursor=` for keyset paging, the next cursor comes in the `X-Next-Cursor` header.
- **Health.** `GET /health/live` (process) and `GET /health/ready` (database; fails as soon as shutdown starts).

## Tests

```bash
npm test             # unit tests: domain rules, config, error mapping
npm run test:cov     # the same with a coverage gate (90% lines, 88% branches)
npm run test:e2e     # supertest against a real embedded PostgreSQL: login and roles, every domain, reports, migrations, seed
npm run check        # typecheck, lint, architecture rules, both test suites, build
```

`test/golden/flows.json` is the recorded behaviour of the original implementation for the main flows; `test/golden-master.e2e-spec.ts` keeps the current code identical to it (except for the few deliberate changes in `scripts/deliberate-changes.ts`).

## Database migrations

The schema changes only through files in `src/migrations`. The baseline is idempotent: it creates the schema on an empty database and adopts a database that already holds the tables (for example a restored dump from before migrations existed). Later migrations are additive (indexes, unique enrolment per child and year, non-negative amounts).

## Known limitations

- `npm audit --omit=dev` reports no vulnerabilities. Three transitive packages are pinned with `overrides` in `package.json` (`uuid`, `glob`, `minimatch`, pulled in by ExcelJS and TypeORM) to patched releases; drop the overrides once those libraries ship the fixes themselves.
- Sign-in rate limits are kept in memory, so they are per instance.
- An attendance must link an activity and an enrolment of the same school year. The service checks this before it writes; the database does not enforce it, and `test/attendance.e2e-spec.ts` guards the rule.

## Stack

NestJS 11, TypeORM, PostgreSQL, JWT, class-validator, zod (configuration), pino, helmet, Terminus, ExcelJS, Jest and supertest.
