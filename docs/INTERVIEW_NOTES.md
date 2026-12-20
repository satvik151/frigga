# SpendWise Interview Notes (25 Q&A)

1. **Why did you separate `app.js` and `server.js`?**
   `server/src/app.js` builds and exports the Express instance without calling `app.listen()`, while `server/src/server.js` connects to MongoDB and starts listening. This lets Jest + Supertest import `app.js` directly against `mongodb-memory-server` without port conflicts.

2. **How are passwords stored and verified?**
   In `server/src/models/User.js`, `password` has `select: false` so it is excluded from queries by default, and a `pre('save')` hook hashes it with `bcryptjs` (10 salt rounds) only when `isModified('password')` is true. During login, `authService.loginUser` calls `.select('+password')` and verifies via `user.comparePassword()`.

3. **What happens if a user is deleted while their JWT is still valid?**
   `protect` in `server/src/middleware/auth.js` does not trust the JWT payload alone—it queries `User.findById(decoded.sub).select('-password')` and throws `ApiError(401, 'User no longer exists')` if missing.

4. **How do you ensure users can only access their own data?**
   Every query and mutation in `categoryService.js`, `expenseService.js`, `budgetService.js`, and `dashboardService.js` includes `user: userId` (`req.user._id`). Additionally, creating or updating an expense or budget verifies that the referenced `category` belongs to `userId` (`ensureUserCategory`).

5. **How does the app seed default categories for new users?**
   `authService.registerUser` calls `seedDefaultCategoriesForUser(user._id)` to insert `Food`, `Transport`, `Rent`, `Entertainment`, `Health`, and `Other` (`DEFAULT_CATEGORIES` in `models/Category.js`) with `isDefault: true`.

6. **Why use a `Category` collection instead of a fixed string enum on `Expense`?**
   A per-user `Category` collection supports both the 6 default categories and custom user categories (`POST /api/categories`), enforced by a unique compound index `{ user: 1, name: 1 }`.

7. **How do you prevent orphaned references when deleting a category?**
   `categoryService.deleteCategory` checks `Expense.countDocuments` and `Budget.countDocuments` in parallel for that user and category, throwing `409 Conflict` if either is greater than 0.

8. **How is validation structured across the API?**
   `middleware/validate.js` takes Zod schemas for `body`, `query`, and `params`, runs `safeParse`, replaces `req[target]` with parsed/normalized data, and passes `ApiError(400, 'Validation failed', details)` to `errorHandler` on failure.

9. **What consistent error shape does the backend return?**
   `middleware/errorHandler.js` formats all errors as `{ error: { message, details } }`, mapping `ApiError`, Mongoose `ValidationError`/`CastError` (400), duplicate key `11000` (409), and JWT errors (401). In production, unexpected 500 errors mask internal messages.

10. **What bug did Code0 catch in `expenseValidator.js` regarding amounts?**
    `z.coerce.number()` coerced boolean `true` to `1`, and `.positive()` allowed `0.001` even though Mongoose `Expense` requires `min: 0.01`. We replaced it with `strictAmountSchema` using `z.preprocess` to reject booleans/empty values and enforce `.min(0.01)`.

11. **How did you fix impossible calendar dates like `2026-02-30`?**
    In `expenseValidator.js`, `parseStrictDate` extracts `YYYY-MM-DD` and checks `isValidCalendarDate` by comparing `Date.UTC` components back against the input year/month/day so rolled-over dates like Feb 30 are rejected with `400`.

12. **How does `listExpenses` handle `endDate` when a user passes `YYYY-MM-DD`?**
    In `expenseService.js`, `parseEndDate` appends `T23:59:59.999Z` to date-only strings so expenses recorded later on the end date are included, and rejects `startDate > endDate` with `400`.

13. **How is search on expense descriptions protected against regex injection?**
    `expenseService.listExpenses` escapes special regex characters (`search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')`) before constructing the case-insensitive `$regex` filter.

14. **How does pagination work on `GET /api/expenses`?**
    `listExpensesSchema` validates `page` (>=1, default 1) and `limit` (1–100, default 10). `expenseService.listExpenses` runs `Expense.find(...).sort(sort).skip(skip).limit(limit)` and `Expense.countDocuments(filter)` in `Promise.all`, returning `{ data, page, limit, total, totalPages }`.

15. **What indexes exist on `Expense` and why?**
    `models/Expense.js` defines `{ user: 1, date: -1 }` (for default date-sorted listing, date-range filters, and monthly aggregations) and `{ user: 1, category: 1 }` (for category filtering and deletion checks).

16. **How does `PUT /api/budgets` handle creating vs updating a monthly budget?**
    `budgetService.upsertBudget` uses `Budget.findOneAndUpdate({ user: userId, category, month }, { $set: { limit } }, { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true })`, leveraging the unique index `{ user: 1, category: 1, month: 1 }`.

17. **How are `isWarning` and `isOverBudget` calculated in `GET /api/budgets/status`?**
    `budgetService.getBudgetStatus` aggregates `Expense` sums per category for the UTC month `[start, end)`, computes `percentUsed = Math.round((spent / limit) * 10000) / 100`, sets `isWarning = percentUsed > 80`, and sets `isOverBudget = percentUsed > 100`.

18. **How does `GET /api/dashboard` compute all widgets efficiently?**
    `dashboardService.getDashboardSummary` runs a single `Expense.aggregate` pipeline using `$facet` (`summary`, `spendByCategory` with `$lookup`, and `dailyTrend` with `$dateToString` in UTC) in parallel with `topExpenses` (`limit(5)`) and `budgetService.getBudgetStatus`.

19. **How is auth rate limiting configured?**
    `middleware/rateLimiter.js` applies `express-rate-limit` to `/api/auth/register` and `/api/auth/login` (`RATE_LIMIT_MAX` default 20 per 15 minutes, raised to 1000 when `NODE_ENV === 'test'`).

20. **How does the React frontend handle expired or invalid JWTs (`401`)?**
    `client/src/api/client.js` intercepts any non-OK `401` response (unless `skipAuthRedirect` is set for login/register), removes `spendwise_token` from `localStorage`, and invokes `unauthorizedHandler` registered by `AuthContext` to clear `user` and redirect to `/login`.

21. **How does `ProtectedRoute.jsx` avoid flashing `/login` on page refresh?**
    `AuthContext` initializes `loading` to `Boolean(getStoredToken())` and validates the token via `GET /api/auth/me`. `ProtectedRoute` renders a loading state while `loading` is true before deciding to render `<Outlet />` or `<Navigate to="/login" />`.

22. **How are budget warning colors rendered in the UI?**
    `BudgetProgress.jsx` maps `isOverBudget` to `.over` (red, `--danger`), `isWarning` to `.warning` (amber, `--warning`), and normal usage to `.normal` (green, `--success`), clamping the bar width to `100%` while displaying the true `percentUsed`.

23. **How is the backend tested without a running MongoDB instance?**
    `server/tests/setup.js` starts an in-memory `MongoMemoryServer` in `beforeAll`, clears all collections in `afterEach`, and stops the server in `afterAll`.

24. **How are frontend components tested in isolation?**
    Vitest + React Testing Library (`client/src/test/*.test.jsx`) mock `useAuth` or `api` with `vi.mock` to test client-side validation, error alerts, form submission, and `BudgetProgress` threshold rendering.

25. **What does `npm run seed` create?**
    `server/src/utils/seed.js` seeds a demo user (`demo@spendwise.app` / `Password123!`), the 6 default categories, 42 expenses spanning 3 months, and 5 budgets for the current month (including near-limit and over-budget categories).
