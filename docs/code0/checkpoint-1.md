# Code0 Checkpoint 1 — Understanding the Login Flow

## Goal
Use Code0 (`frigga.code0`) to understand how the SpendWise login and authentication flow works end to end, from the HTTP request to JWT issuance and protected route verification.

## Which Code0 Feature to Use
- **Code Graph / Feature Tracing** (or Code0 Chat with `@workspace` / Code Graph context enabled in VS Code).

## Exact Question to Ask Code0
> "Using the Code Graph, trace the end-to-end login and authentication flow in `server/`. Start from `POST /api/auth/login` and `GET /api/auth/me`, and list every file, middleware, service method, Mongoose model hook/method, and error-handling path involved."

## Candidate Verification Checklist (Run Yourself)
After Code0 answers, verify its claims against the running app and codebase:

1. **Check the files Code0 named** exist in `server/src/`:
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

2. **Trace the flow with `curl` (or Postman)** once MongoDB and the server (`cd server && npm run dev`) are running:

   - **Step A — Register a test user (`201 Created`)**:
     ```bash
     curl -i -X POST http://localhost:5000/api/auth/register \
       -H "Content-Type: application/json" \
       -d '{"name":"Test User","email":"test@example.com","password":"password123"}'
     ```
     **Expected**: `201 Created` with JSON `{ "token": "<jwt>", "user": { "id": "...", "name": "Test User", "email": "test@example.com" } }`.

   - **Step B — Login with valid credentials (`200 OK`)**:
     ```bash
     curl -i -X POST http://localhost:5000/api/auth/login \
       -H "Content-Type: application/json" \
       -d '{"email":"test@example.com","password":"password123"}'
     ```
     **Expected**: `200 OK` with JSON `{ "token": "<jwt>", "user": { ... } }`.

   - **Step C — Login with wrong password (`401 Unauthorized`)**:
     ```bash
     curl -i -X POST http://localhost:5000/api/auth/login \
       -H "Content-Type: application/json" \
       -d '{"email":"test@example.com","password":"wrong"}'
     ```
     **Expected**: `401 Unauthorized` with `{ "error": { "message": "Invalid email or password", "details": null } }`.

   - **Step D — Access protected `/api/auth/me` with token (`200 OK`)**:
     ```bash
     curl -i http://localhost:5000/api/auth/me \
       -H "Authorization: Bearer <PASTE_JWT_HERE>"
     ```
     **Expected**: `200 OK` with `{ "user": { "id": "...", "name": "Test User", "email": "test@example.com" } }`.

   - **Step E — Access `/api/auth/me` without token (`401 Unauthorized`)**:
     ```bash
     curl -i http://localhost:5000/api/auth/me
     ```
     **Expected**: `401 Unauthorized` with `{ "error": { "message": "Authentication required", "details": null } }`.

3. **Paste back here**:
   - What Code0 returned (verbatim)
   - Any screenshot paths if you captured Code0's Code Graph / response
