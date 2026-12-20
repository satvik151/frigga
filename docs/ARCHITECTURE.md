# SpendWise Architecture

## 1. Overview
SpendWise is a full-stack MERN (MongoDB, Express, React, Node.js) expense and budget tracker organized as a two-package workspace:
- `server/`: REST API built with Express, Mongoose, Zod, and JWT authentication.
- `client/`: Single-page React application built with Vite, React Router, and Recharts.

## 2. Backend Modules (`server/src/`)
| Layer | Directory | Responsibility |
| --- | --- | --- |
| Entry & App | `server.js`, `app.js` | `app.js` configures Express middleware and routes without listening, enabling Supertest integration tests. `server.js` connects to MongoDB and starts the HTTP server. |
| Config | `config/env.js`, `config/db.js` | Loads `.env` via `dotenv`, validates production `JWT_SECRET`, and manages Mongoose connection lifecycle. |
| Models | `models/User.js`, `Category.js`, `Expense.js`, `Budget.js` | Mongoose schemas, bcrypt pre-save hook (`User`), enum constraints, and compound indexes. |
| Middleware | `middleware/auth.js`, `validate.js`, `rateLimiter.js`, `errorHandler.js`, `notFound.js` | JWT verification (`protect`), Zod schema validation (`validate`), auth rate limiting, 404 fallback, and centralized `{ error: { message, details } }` formatting. |
| Validators | `validators/*Validator.js` | Zod schemas for `body`, `query`, and `params`. |
| Services | `services/*Service.js` | Business logic, user-scoped MongoDB queries, and aggregation pipelines (`dashboardService.js`, `budgetService.js`). |
| Controllers | `controllers/*Controller.js` | Thin HTTP handlers wrapped in `asyncHandler` that delegate to services and set status codes. |
| Routes | `routes/*Routes.js` | Express routers composing rate limiting, `protect`, `validate`, and controller handlers. |
| Utilities | `utils/ApiError.js`, `asyncHandler.js`, `seed.js` | Structured error class, async rejection forwarder, and demo data seeder. |

## 3. Request Lifecycle
1. Security & parsing middleware in `app.js`: `helmet()` -> `cors()` -> `morgan()` (non-test) -> `express.json()`.
2. Route matching (`/api/auth`, `/api/categories`, `/api/expenses`, `/api/budgets`, `/api/dashboard`, `/api/health`).
3. Protected routes execute `protect` (`middleware/auth.js`), which verifies the `Authorization: Bearer <token>` JWT and loads the `User` (excluding `password`) onto `req.user`.
4. `validate(schema)` (`middleware/validate.js`) parses `req.body`, `req.query`, and `req.params` with Zod, normalizing values or forwarding `ApiError(400, 'Validation failed', details)`.
5. Controller wrapped in `asyncHandler` invokes the service layer and returns JSON.
6. Unmatched routes hit `notFound`; all errors flow to `errorHandler` (`middleware/errorHandler.js`), which maps `ApiError`, Mongoose `ValidationError`/`CastError`, duplicate key `11000` (409), and JWT errors (401) into `{ error: { message, details } }`.

## 4. Authentication Flow
- **Register (`POST /api/auth/register`)**: Validates input, checks duplicate email (409), creates `User` (hashing password with 10-round `bcryptjs` in `User.pre('save')`), seeds the 6 default categories (`Food`, `Transport`, `Rent`, `Entertainment`, `Health`, `Other`) via `seedDefaultCategoriesForUser`, and returns `{ token, user }`.
- **Login (`POST /api/auth/login`)**: Explicitly selects `+password`, verifies via `user.comparePassword(password)`, and returns `{ token, user }` with a JWT signed with `sub: user._id` and `email`.
- **Client Handling (`client/src/api/client.js`, `AuthContext.jsx`)**: Stores JWT in `localStorage` (`spendwise_token`), attaches `Authorization: Bearer` to all requests, and triggers `unauthorizedHandler` to clear state and redirect to `/login` on any `401` response.

## 5. Data Model & Indexes
- **User**: `{ name, email (unique), password (select: false), timestamps }`
- **Category**: `{ name, user (ref User), isDefault, timestamps }` — unique index `{ user: 1, name: 1 }`
- **Expense**: `{ amount (min 0.01), category (ref Category), description, date, paymentMethod (cash|card|upi|other), user (ref User), timestamps }` — indexes `{ user: 1, date: -1 }` and `{ user: 1, category: 1 }`
- **Budget**: `{ user (ref User), category (ref Category), month (YYYY-MM), limit (min 0.01), timestamps }` — unique index `{ user: 1, category: 1, month: 1 }`

## 6. Key Design Decisions
- **Separate `app.js` and `server.js`**: Allows Supertest to import the Express app directly with `mongodb-memory-server` without binding a TCP port.
- **Per-user `Category` collection instead of a static enum**: Lets every user start with the 6 default categories while supporting custom categories and safe deletion guards (`categoryService.deleteCategory` blocks deletion if referenced by `Expense` or `Budget`).
- **UTC month boundaries (`getMonthRangeUTC`)**: Budget status and dashboard aggregations query `[YYYY-MM-01T00:00:00Z, nextMonthT00:00:00Z)` consistently regardless of server local timezone.
- **MongoDB `$facet` in `dashboardService.getDashboardSummary`**: Computes `totalSpent`/`expenseCount`, `spendByCategory` (with `$lookup` on `categories`), and `dailyTrend` in a single aggregation round-trip.
