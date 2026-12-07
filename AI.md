# AI Usage & Engineering Notes

## Workflow & Approach
I used AI assistance as a force multiplier for scaffolding, DTO/schema boilerplate, and initial test setup, while manually reviewing generated files, verifying runtime behavior, and owning architectural and security decisions. Rather than generating the entire application in one unreviewed pass, I scoped the NestJS + MongoDB backend first and paused for verification before building the React frontend.

## Backend: AI-Assisted Components
- **App configuration & middleware:** Environment schema validation (`@nestjs/config` + Joi), CORS setup, `helmet`, global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`), global exception filter, logging interceptor, and Swagger setup.
- **User & Auth modules:** Mongoose `User` schema, signup/signin DTOs, password hashing with `bcrypt`, JWT authentication guard/strategy, duplicate-email (`11000` -> `409 Conflict`) handling, and generic `401 Unauthorized` responses on invalid login credentials.
- **Test suites:** Unit tests for controller and services and end-to-end auth tests using `mongodb-memory-server`.

## What Worked Well
- **Explicit technical constraints:** Specifying exact validation rules, `select: false` on `password`, `ValidationPipe` flags, and scope boundaries ("stop after `./backend`") avoided vague defaults and kept changes focused.
- **Command-backed verification:** Requiring build, lint, unit tests, and e2e tests helped surface runtime/test issues early rather than relying on code generation alone.

## Corrections, Edge Cases & Rework
- **NestJS CLI & dependency compatibility:** `@nestjs/cli@latest` paused on an interactive `@nestjs/observe` prompt and targeted newer Node versions, so scaffolding was re-run non-interactively with `@nestjs/cli@11` and `@nestjs/swagger@^11.0.0` to match NestJS 11 peer dependencies.
- **TypeScript `isolatedModules` + ESLint strictness:** Fixed `TS1272` in `src/app.controller.ts` (`import type { HealthStatus }`) and `@typescript-eslint/no-base-to-string` in `src/users/user.schema.ts` transform logic.
- **E2E test environment & Mongoose 9 (`mongodb@7.9.1`) handshake:**
  - `ConfigModule.forRoot` evaluates validation at module import time, so `test/setup-env.ts` supplies baseline test env vars and `test/app.e2e-spec.ts` overrides `ConfigService` with the dynamic `MongoMemoryServer` URI.
  - `mongodb@7.6.0+` dynamically imports `os` inside Jest's VM, which failed handshake metadata serialization until `test:e2e` was configured with `node --experimental-vm-modules`.
  - Switched e2e cleanup from `dropDatabase()` to `deleteMany({})` plus `model.init()` in `beforeAll` so the unique `email` index is preserved across tests and MongoDB `11000` duplicate-key handling (`409 Conflict`) is genuinely exercised.
- **Backend Code Review & Edge Cases Flagged (Pre-Frontend Pause):**
  - `bcrypt` 72-byte UTF-8 input truncation vs `SignupDto`'s `@MaxLength(128)` (passwords > 72 bytes have trailing bytes ignored by `bcrypt`).
  - `JwtStrategy.validate` calls `usersService.findById(payload.sub)`; a non-ObjectId `sub` (if ever signed with the secret) would trigger a Mongoose `CastError` -> `500` via `AllExceptionsFilter` rather than `401`.
  - `LoggingInterceptor` runs after Guards and Pipes, so `401` rejections from `JwtAuthGuard` and `400` DTO rejections from `ValidationPipe` are handled by `AllExceptionsFilter` without HTTP timing logs from the interceptor.
  - `setupSwagger(app)` in `src/main.ts` currently mounts `/api/docs` unconditionally (consider gating behind `NODE_ENV !== 'production'` if needed).
  - Password special-character rule (`[^A-Za-z0-9\s]`) intentionally excludes whitespace and `[A-Za-z]` checks ASCII letters; `password` is intentionally not trimmed.
  - Live `curl` verification with `"password": "weak"` revealed a `class-validator` quirk: multiple `@Matches` decorators on the same `password` field share the `matches` constraint key, so while any missing rule still triggers `400 Bad Request`, simultaneous `@Matches` failures only surface one `@Matches` message in `ValidationError.constraints`.
- **Live Manual Verification (`curl` + Docker `mongosh`):** Verified `GET /health` (`200`), `POST /auth/signup` (`201`, `409` duplicate email, `400` DTO validation & `forbidNonWhitelisted`), `POST /auth/signin` (`200`, generic `401` on unknown email or wrong password), `GET /auth/me` (`401` unauthenticated, `200` with Bearer JWT), Helmet/CORS headers, and persisted MongoDB user timestamps.

## Decisions & Trade-offs
- **Monorepo layout (`./backend` and `./frontend`):** Keeps backend and frontend dependencies, scripts, and environment configs isolated and easy to run or test independently.
- **Security hygiene:** Password hashes are excluded by default (`select: false`), `ValidationPipe` rejects unknown properties (`forbidNonWhitelisted: true`), and signin avoids leaking whether an email exists.

## Frontend & Final Polish (In Progress)
- *(Update after building `./frontend` with what was generated, what you changed/reworked, and any bonus features added such as CI or extra tests.)*