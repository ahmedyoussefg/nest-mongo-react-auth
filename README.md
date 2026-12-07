# Latch

Full-stack user authentication application built with **NestJS**, **MongoDB (Mongoose)**, and **React + TypeScript (Vite)**.

## Repository Structure

```text
.
├── backend/   # NestJS + Mongoose REST API (JWT auth, validation, Swagger, tests)
├── frontend/  # React + TypeScript + Vite SPA (/signup, /signin, protected /app)
├── AI.md      # AI usage notes, engineering decisions, and rework log
└── README.md
```

## Prerequisites

- **Node.js** `>= 20.19` (verified with `v20.20.0`) and **npm**
- **MongoDB** (local installation or Docker)

## Quick Start

### 1. Start MongoDB

Using Docker:

```bash
docker run -d --name latch-mongo -p 27017:27017 mongo:7
```

Or ensure a local `mongod` instance is listening on `mongodb://localhost:27017`.

### 2. Configure & Run Backend (`./backend`)

```bash
cd backend
cp .env.example .env
npm install
npm run start:dev
```

Backend environment variables (`backend/.env.example`):

| Variable | Default / Example | Description |
| --- | --- | --- |
| `PORT` | `3000` | HTTP server port |
| `MONGODB_URI` | `mongodb://localhost:27017/auth-app` | MongoDB connection URI (required) |
| `JWT_SECRET` | `change-this-to-a-strong-random-secret-at-least-32-chars` | JWT signing secret, min 16 chars (required) |
| `JWT_EXPIRES_IN` | `1d` | JWT expiration duration |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed CORS origin(s), comma-separated |

- API base URL: `http://localhost:3000`
- Swagger / OpenAPI docs: `http://localhost:3000/api/docs`

### 3. Configure & Run Frontend (`./frontend`)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Frontend environment variables (`frontend/.env.example`):

| Variable | Default / Example | Description |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:3000` | Backend API base URL |

Open `http://localhost:5173`.

## API Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Service health check (`{ status, timestamp }`) |
| `POST` | `/auth/signup` | Public | Register a new user; returns `{ accessToken, user }` (`201`, or `409` on duplicate email) |
| `POST` | `/auth/signin` | Public | Authenticate credentials; returns `{ accessToken, user }` (`200`, or generic `401`) |
| `GET` | `/auth/me` | Bearer JWT | Returns `{ id, name, email }` for the authenticated user |

## Validation Rules

Enforced on both the React frontend and NestJS backend (`ValidationPipe` with `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`):

- **Name:** Required, trimmed, minimum 3 characters (max 100).
- **Email:** Required, trimmed, lowercased, valid email format (unique in MongoDB).
- **Password:** Minimum 8 characters, at least one letter, one number, and one special character (excluding whitespace).

## Running Tests & Quality Checks

### Backend (`./backend`)

```bash
npm run build      # Compile TypeScript (nest build)
npm run lint       # ESLint + Prettier check
npm test           # Unit tests (Jest)
npm run test:e2e   # End-to-end tests against mongodb-memory-server
```

### Frontend (`./frontend`)

```bash
npm run typecheck  # TypeScript check (tsc -b --noEmit)
npm run lint       # ESLint
npm test           # Component & validation tests (Vitest + Testing Library)
npm run build      # Production bundle (tsc -b && vite build)
```

## Production & Bonus Highlights

- **Security:** `bcrypt` password hashing (cost 12), timing-uniform signin comparison, `select: false` + `toJSON`/`toObject` password stripping, `helmet` security headers, strict DTO whitelisting, and Joi startup env validation.
- **Observability & Error Handling:** Global `AllExceptionsFilter` for normalized JSON error payloads without stack-trace leaks, and `LoggingInterceptor` for HTTP method/route/status/latency logging.
- **API Docs & Automated Tests:** Interactive Swagger UI at `/api/docs`, Jest unit + `mongodb-memory-server` e2e suites on the backend, and Vitest + React Testing Library suites on the frontend.
