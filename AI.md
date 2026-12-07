# AI Usage & Engineering Notes

## Workflow & Approach
I used AI assistance as a force multiplier for scaffolding, DTO/schema boilerplate, and initial test setup, while manually reviewing generated files, verifying runtime behavior, and owning architectural and security decisions. Rather than generating the entire application in one unreviewed pass, I scoped the NestJS + MongoDB backend first, verified it with automated tests and live `curl` + `mongosh` checks, committed it, and then built the React + TypeScript frontend (`Latch`).

## AI-Assisted Components
- **Backend (`./backend`):**
  - **App configuration & middleware:** Environment schema validation (`@nestjs/config` + Joi), CORS setup, `helmet`, global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`), global `AllExceptionsFilter`, `LoggingInterceptor`, and Swagger/OpenAPI docs (`/api/docs`).
  - **User & Auth modules:** Mongoose `User` schema (`select: false` on `password`, timestamps), signup/signin DTOs, password hashing with `bcrypt`, JWT authentication guard/strategy, duplicate-email (`11000` -> `409 Conflict`) handling, and generic `401 Unauthorized` responses on invalid login credentials.
  - **Test suites:** Jest unit tests for controller and services and end-to-end auth tests using `mongodb-memory-server`.
- **Frontend (`./frontend`):**
  - **Core architecture:** Typed `fetch` API client (`src/api/authApi.ts`), `AuthProvider` with `GET /auth/me` session hydration on startup/reload, route guards (`ProtectedRoute`, `PublicOnlyRoute`, `RootRedirect`), and client-side validation helpers (`src/utils/validation.ts`) matching backend rules.
  - **UI & tests:** Sign Up, Sign In, and protected `/app` pages (`Welcome to the application.`, user profile display, logout, and a subtle reviewer-friendly initials-badge easter egg) plus Vitest + React Testing Library specs.
- **Documentation:** Root `README.md` with setup, environment variables, endpoints, validation rules, and test commands.

## What Worked Well
- **Explicit technical constraints:** Specifying exact validation rules, `select: false` on `password`, `ValidationPipe` flags, and staged checkpoints ("stop after `./backend`", then `./frontend`) avoided vague defaults and kept changes focused.
- **Command-backed verification:** Requiring build, lint, typecheck, unit tests, and e2e tests after each stage surfaced real runtime/tooling issues early instead of relying on generated code at face value.

## Corrections, Edge Cases & Rework
- **NestJS CLI & dependency compatibility:** `@nestjs/cli@latest` paused on an interactive `@nestjs/observe` prompt and targeted newer Node versions, so scaffolding was re-run non-interactively with `@nestjs/cli@11` and `@nestjs/swagger@^11.0.0` to match NestJS 11 peer dependencies.
- **TypeScript `isolatedModules` + ESLint strictness:** Fixed `TS1272` in `backend/src/app.controller.ts` (`import type { HealthStatus }`) and `@typescript-eslint/no-base-to-string` in `backend/src/users/user.schema.ts` transform logic.
- **E2E test environment & Mongoose 9 (`mongodb@7.9.1`) handshake:**
  - `ConfigModule.forRoot` evaluates validation at module import time, so `test/setup-env.ts` supplies baseline test env vars and `test/app.e2e-spec.ts` overrides `ConfigService` with the dynamic `MongoMemoryServer` URI.
  - `mongodb@7.6.0+` dynamically imports `os` inside Jest's VM, which failed handshake metadata serialization until `test:e2e` was configured with `node --experimental-vm-modules`.
  - Switched e2e cleanup from `dropDatabase()` to `deleteMany({})` plus `model.init()` in `beforeAll` so the unique `email` index is preserved across tests and MongoDB `11000` duplicate-key handling (`409 Conflict`) is genuinely exercised.
- **Backend review notes & edge cases:**
  - `bcrypt` truncates inputs past 72 UTF-8 bytes while `SignupDto` allows `@MaxLength(128)`; `JwtStrategy.validate` relies on valid ObjectId `sub` claims; `LoggingInterceptor` runs after guards/pipes so `401`/`400` guard/pipe rejections are handled directly by `AllExceptionsFilter`.
  - Live `curl` testing showed `class-validator`'s multiple `@Matches` decorators on `password` share the `matches` constraint key, so simultaneous rule failures still return `400` while surfacing one `@Matches` message at a time.
- **Frontend refinements after generation:**
  - **Vite 6 + Vitest 3 & `eslint-plugin-react-refresh`:** Split `vitest.config.ts` from `vite.config.ts` to keep `tsc -b` clean, and separated `auth-context.ts`, `AuthProvider.tsx`, and `useAuth.ts` so fast-refresh ESLint rules pass without warnings.
  - **UI de-bloating & tone:** Chose lightweight plain CSS (`src/styles/global.css`) over heavy UI libraries, removed an overly developer-focused `"Check session (/auth/me)"` button from `/app` (since `/auth/me` already runs automatically on session load), renamed the placeholder `auth.app` brand to `Latch`, and toned the avatar easter egg to be warm and professional for reviewers.

## Decisions & Trade-offs
- **Monorepo layout (`./backend` and `./frontend`):** Keeps backend and frontend dependencies, scripts, and environment configs isolated and easy to run or test independently.
- **Security hygiene:** Password hashes are excluded by default (`select: false`), `ValidationPipe` rejects unknown properties (`forbidNonWhitelisted: true`), signin uses a uniform `401` response and dummy `bcrypt` comparison on unknown emails, and persisted frontend tokens are re-validated via `GET /auth/me`.

## Verification Summary
- **Automated checks:** Backend `build`, `lint`, Jest unit tests (3 suites, 10 tests), and `mongodb-memory-server` e2e tests (1 suite, 4 tests); Frontend `typecheck`, `lint`, Vitest tests (2 files, 7 tests), and Vite production `build`.
- **Manual verification:** Full `curl` + Docker `mongosh` verification against `./backend` and end-to-end browser verification of signup, signin, protected `/app`, reload/refresh session persistence, and logout across `./frontend` + `./backend`.
