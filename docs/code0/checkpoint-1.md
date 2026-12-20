# Code0 Checkpoint 1 — Prompt and Verification Plan (Login Flow)

## Objective
Trace the SpendWise login and authentication flow end to end using Code0 (`frigga.code0`), from HTTP request to JWT issuance and protected-route verification.

## Code0 Feature
- **Code Graph / Feature Tracing** (or Code0 Chat with `@workspace` context enabled in VS Code).

## Prompt
> "Using the Code Graph, trace the end-to-end login and authentication flow in `server/`. Start from `POST /api/auth/login` and `GET /api/auth/me`, and list every file, middleware, service method, Mongoose model hook/method, and error-handling path involved."

## Verification Plan
1. Confirm every file Code0 names exists in `server/src/`:
   - `server/src/app.js`
   - `server/src/routes/authRoutes.js`
   - `server/src/middleware/rateLimiter.js`
   - `server/src/middleware/validate.js`
   - `server/src/validators/authValidator.js`
   - `server/src/controllers/authController.js`
   - `server/src/services/authService.js`
   - `server/src/models/User.js`
   - `server/src/middleware/auth.js`
   - `server/src/middleware/errorHandler.js`

2. Trace the live HTTP flow against a running server (`cd server && npm run dev`) using `curl` (or run `scripts/verify.sh` / `scripts/verify.ps1`):
   - `POST /api/auth/register` -> `201 Created` with `{ token, user }`
   - `POST /api/auth/login` (valid credentials) -> `200 OK` with `{ token, user }`
   - `POST /api/auth/login` (wrong password) -> `401 Unauthorized` with `{ error: { message, details } }`
   - `GET /api/auth/me` (with `Authorization: Bearer <token>`) -> `200 OK` with `{ user }`
   - `GET /api/auth/me` (without token) -> `401 Unauthorized` with `{ error: { message: "Authentication required", details: null } }`
