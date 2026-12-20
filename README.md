# SpendWise — Expense & Budget Tracker

## 1. Project Name & Description
**SpendWise** is a full-stack MERN (MongoDB, Express, React, Node.js) personal finance application for tracking daily expenses, organizing spending into per-user categories, setting monthly category budgets with threshold alerts, and visualizing monthly spending trends on an interactive dashboard.

---

## 2. Features
- **Authentication & Authorization**: User registration and login with `bcryptjs` password hashing, JWT bearer tokens, protected routes, auth rate limiting, and strict per-user data isolation.
- **Per-User Categories**: Automatic seeding of 6 default categories (`Food`, `Transport`, `Rent`, `Entertainment`, `Health`, `Other`) on registration, plus custom category creation and deletion guards (blocks deleting categories referenced by expenses or budgets).
- **Expenses Management**: Full CRUD with Zod validation, filtering by category, date range, and payment method (`cash`, `card`, `upi`, `other`), case-insensitive description search, sorting, and server-side pagination (`{ data, page, limit, total, totalPages }`).
- **Monthly Budgets & Alerts**: Upsert monthly category limits (`YYYY-MM`), compute `spent`, `remaining`, and `percentUsed` via MongoDB aggregation, and flag categories over 80% (`Near Limit`) and over 100% (`Over Budget`).
- **Analytics Dashboard**: Monthly summary stat cards, Spend by Category bar chart, Daily Spend Trend area chart (Recharts), Top 5 Expenses table, and Budget Status overview.
- **Responsive React UI**: Client-side form validation, loading/empty/error states, and automatic logout on `401` responses.

---

## 3. Technologies
- **Backend**: Node.js, Express 4, MongoDB, Mongoose 8, Zod, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `morgan`, `dotenv`
- **Frontend**: React 18, Vite 5, React Router 7, Recharts 2, Lucide Icons
- **Testing & Tooling**: Jest, Supertest, `mongodb-memory-server`, Vitest, React Testing Library, ESLint, Prettier

---

## 4. Architecture

```mermaid
flowchart LR
  Client["React + Vite Client\n(AuthContext, Pages, Recharts)"] -->|HTTPS / JSON + JWT| API["Express App\n(helmet, cors, morgan)"]
  API --> AuthMW["protect + validate\n(JWT + Zod)"]
  AuthMW --> Controllers["Controllers\n(asyncHandler)"]
  Controllers --> Services["Services\n(Ownership + Aggregation)"]
  Services --> Models["Mongoose Models\n(User, Category, Expense, Budget)"]
  Models --> MongoDB[("MongoDB")]
```

### Folder Structure
```text
spendwise/
├── client/
│   ├── src/
│   │   ├── api/            # Fetch client with JWT header & 401 auto-logout
│   │   ├── components/     # Layout, ProtectedRoute, BudgetProgress
│   │   ├── context/        # AuthContext
│   │   ├── pages/          # LoginPage, DashboardPage, ExpensesPage, ExpenseFormPage, BudgetsPage
│   │   ├── test/           # Vitest + React Testing Library specs
│   │   └── utils/          # Currency, date, and month formatting
│   ├── .env.example
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/         # env.js, db.js
│   │   ├── controllers/    # auth, category, expense, budget, dashboard
│   │   ├── middleware/     # auth, validate, rateLimiter, errorHandler, notFound
│   │   ├── models/         # User, Category, Expense, Budget
│   │   ├── routes/         # Express route definitions
│   │   ├── services/       # Business logic, categoryAccess, MongoDB aggregations
│   │   ├── utils/          # ApiError, asyncHandler, seed.js
│   │   ├── validators/     # Zod schemas + shared strict money/date validators
│   │   ├── app.js          # Express app (exported for Supertest)
│   │   └── server.js       # DB connection + HTTP listener
│   ├── tests/              # Jest + Supertest + mongodb-memory-server specs
│   ├── .env.example
│   └── package.json
├── docs/
    ├── ARCHITECTURE.md
    ├── INTERVIEW_NOTES.md
    ├── CODE0_LOG.md
    ├── SETUP_ATLAS.md
    ├── code0/              # Checkpoint briefs (1–5) & screenshots/
    ├── screenshots/        # Browser verification screenshots
    └── verification/       # Candidate verification guide & bug reproduction steps
└── scripts/
    ├── verify.sh           # Unix/Git Bash verification script
    └── verify.ps1          # Windows PowerShell verification script
```

---

## 5. Setup & Installation

### Prerequisites
- Node.js 18+ (tested on `v26.13.1`)
- MongoDB 6+ (local `mongod` or MongoDB Atlas — see [docs/SETUP_ATLAS.md](docs/SETUP_ATLAS.md))

### Steps
1. **Install backend dependencies**:
   ```bash
   cd server
   npm install
   cp .env.example .env
   ```
   Update `server/.env` with your `MONGODB_URI` and a strong `JWT_SECRET`.

2. **Install frontend dependencies**:
   ```bash
   cd ../client
   npm install
   cp .env.example .env
   ```

3. **Seed demo data (optional, requires running MongoDB)**:
   ```bash
   cd ../server
   npm run seed
   ```
   Seeds `demo@spendwise.app` / `Password123!`, 6 default categories, 42 expenses across 3 months, and 5 budgets for the current month.

---

## 6. Running the App
Start the backend and frontend in separate terminals:

```bash
# Terminal 1 — Backend (http://localhost:5000)
cd server
npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd client
npm run dev
```

---

## 7. Screenshots
Captured from the live running application (`http://localhost:5173`):

### Dashboard
![SpendWise Dashboard](docs/screenshots/dashboard.png)

### Expenses List & Filters
![SpendWise Expenses](docs/screenshots/expenses.png)

### Budgets & Over-Budget Warning
![SpendWise Budgets](docs/screenshots/budgets.png)

---

## 8. AI Development Experience — Code0
SpendWise was built across five phased checkpoints using **Code0 (`frigga.code0`)** in VS Code alongside other AI tools used for scaffolding and test/documentation drafting. Every Code0 interaction and independent verification run is recorded in [docs/CODE0_LOG.md](docs/CODE0_LOG.md), backed by [docs/verification/run-20261220-221145.txt](docs/verification/run-20261220-221145.txt), [docs/verification/manual-401-checks.txt](docs/verification/manual-401-checks.txt), [docs/verification/bug-repro-4-5.txt](docs/verification/bug-repro-4-5.txt), and session screenshots in `docs/code0/screenshots/`:

- **Strengths observed**: Code0 produced accurate line-level traces (even falling back cleanly to direct file inspection when the Code Graph was not yet indexed), caught a subtle cross-entity category-deletion gap during planning, and identified three genuine validation bugs during code review (boolean amount coercion, `0.01` minimum mismatch, and calendar date rollover like `2026-02-30`) as well as duplicated helper/validator logic.
- **Verification discipline**: Checked Code0's file and line citations at the referenced commits (`docs/verification/line-checks-0b3025e-558690c.txt`), verified auth and rate-limit behavior against MongoDB Atlas (`docs/verification/run-20261220-221145.txt`, `docs/verification/manual-401-checks.txt`), reproduced the boolean-amount and boolean-limit bugs with failing tests before fixing (`docs/verification/bug-repro-4-5.txt`), and ran the full `server/` and `client/` test, lint, and format suites on `master`.

---

## 9. Code0 Tasks (Summary of Logged Entries)
Full verbatim records and verification outputs are in [docs/CODE0_LOG.md](docs/CODE0_LOG.md), with Code0 session screenshots in [docs/code0/screenshots/](docs/code0/screenshots/) (`Screenshot (17).png` – `Screenshot (39).png`):

1. **Checkpoint 1 — Understanding (Login Flow)**: Traced `POST /api/auth/login` and `GET /api/auth/me` across `app.js`, `authRoutes.js`, `rateLimiter.js`, `validate.js`, `authService.js`, `User.js`, and `errorHandler.js`; verified line numbers at `0b3025e` via `Select-String`, live MongoDB Atlas auth flow (`201`/`200`/`200`), manual `curl.exe` `401` checks, and `RateLimit-Limit: 20` headers on `/api/auth/login`.
2. **Checkpoint 2 — Impact Analysis (Expense Model)**: Analyzed adding an optional `notes` field to `Expense.js`; Code0's list and line numbers at `558690c` were accurate, and manual inspection confirmed `notes` would also flow into the dashboard's `topExpenses` output without edits.
3. **Checkpoint 3 — Planning (Budgets Feature)**: Generated an implementation plan for `/api/budgets` and `/api/budgets/status`; compared plan vs. implementation (matched routes, `> 80%` / `> 100%` flags, and `Budget.countDocuments()` deletion guard; noted `POST` alias, UTC month default, and `dashboardService` reuse); full suite `26/26` passing on `master`.
4. **Checkpoint 4 — Code Review (Expenses API)**: Identified boolean coercion (`amount: true`), `< 0.01` mismatch, `2026-02-30` date rollover, and reversed date-range queries; reproduced the boolean-amount bug with a failing test at `2aac3f2`, fixed it alongside sub-cent, calendar-date, and reversed-range gaps in `762ccbc`, documented timezone dependence under Known Limitations, and verified `26/26` passing on `master`.
5. **Checkpoint 5 — Refactor & Bug Investigation**: Identified duplicated `ensureUserCategory` across `expenseService.js`/`budgetService.js` and the same boolean/sub-cent coercion gap in `budgetValidator.js`; reproduced the boolean-limit bug at `57c6815`, extracted `categoryAccess.js` and `validators/common.js` in `6d3f4e9`, and verified `26/26` backend tests passing on `master`.

---

## API Reference

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | No | Health check (`{ status: "ok" }`) |
| `POST` | `/api/auth/register` | No | Register user & seed default categories |
| `POST` | `/api/auth/login` | No | Login & receive JWT |
| `GET` | `/api/auth/me` | Yes | Get authenticated user profile |
| `GET` | `/api/categories` | Yes | List user's categories |
| `POST` | `/api/categories` | Yes | Create custom category |
| `DELETE` | `/api/categories/:id` | Yes | Delete unused category |
| `GET` | `/api/expenses` | Yes | List expenses (filters, search, sort, pagination) |
| `POST` | `/api/expenses` | Yes | Create expense |
| `GET` | `/api/expenses/:id` | Yes | Get single expense |
| `PUT` | `/api/expenses/:id` | Yes | Update expense |
| `DELETE` | `/api/expenses/:id` | Yes | Delete expense |
| `GET` | `/api/budgets?month=YYYY-MM` | Yes | List monthly budgets |
| `PUT` | `/api/budgets` | Yes | Upsert monthly category budget |
| `GET` | `/api/budgets/status?month=YYYY-MM` | Yes | Monthly budget progress & >80% / >100% flags |
| `DELETE` | `/api/budgets/:id` | Yes | Delete budget |
| `GET` | `/api/dashboard?month=YYYY-MM` | Yes | Monthly spend summary, category breakdown, daily trend, top 5, budget status |

All errors use `{ "error": { "message": "...", "details": [...] | null } }`.

---

## Testing

```bash
# Backend (Jest + Supertest + mongodb-memory-server)
cd server
npm test
npm run lint
npm run format:check

# Frontend (Vitest + React Testing Library)
cd client
npm test
npm run lint
npm run format:check
npm run build
```

---

## Known Limitations
- **JWT storage in `localStorage`**: Convenient for SPA development, though production deployments with higher XSS sensitivity should consider `HttpOnly` cookies.
- **UTC month boundaries**: Budget status and dashboard aggregations bucket expenses using UTC `[YYYY-MM-01T00:00:00Z, nextMonthT00:00:00Z)`. Users in non-UTC timezones submitting local timestamps near midnight on month boundaries may see expenses bucketed by UTC date.
- **No category rename endpoint**: Users can create and delete unused categories, but renaming an existing category is not yet exposed.
- **Single currency (`USD`)**: Frontend formatting (`client/src/utils/format.js`) currently formats amounts in `USD` without per-user currency preferences.
- **MongoDB Atlas setup**: Verified end-to-end against a persistent MongoDB Atlas (M0) cluster (`npm run seed` and `.\scripts\verify.ps1`); requires a configured `server/.env` with `MONGODB_URI` and `JWT_SECRET` (see [docs/SETUP_ATLAS.md](docs/SETUP_ATLAS.md)).
