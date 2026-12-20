# Code0 Usage Log

This log records genuine Code0 (`frigga.code0`) sessions and independent verification performed during development of SpendWise.

---

## Entry 1 — Checkpoint 1: Understanding the Login Flow
- **Task**: Trace end-to-end login flow (`POST /api/auth/login` and `GET /api/auth/me`) using Code0.
- **What I asked Code0**:
  > "Using the Code Graph, trace the end-to-end login and authentication flow in `server/`. Start from `POST /api/auth/login` and `GET /api/auth/me`, and list every file, middleware, service method, Mongoose model hook/method, and error-handling path involved."
- **What Code0 returned**:
  > "The Code Graph is not currently indexed for this checkout, so I traced the committed server/ files directly.
  >
  > POST /api/auth/login:
  > 1. Server setup: server/src/server.js, server/src/config/db.js, server/src/config/env.js
  > 2. Express pipeline: server/src/app.js:28, server/src/routes/authRoutes.js:11 (authRateLimiter -> validate(loginSchema) -> authController.login)
  > 3. Middleware: server/src/middleware/rateLimiter.js (429, 1000 in tests), server/src/validators/authValidator.js:22, server/src/middleware/validate.js
  > 4. Controller: server/src/controllers/authController.js:9 (asyncHandler, returns 200 { token, user })
  > 5. Service: server/src/services/authService.js:43 (loginUser, .select('+password'), comparePassword, signToken with sub/email/7d, formatUser)
  > 6. Mongoose model: server/src/models/User.js (select: false, pre('save') 10-round bcrypt, no hook on login)
  >
  > GET /api/auth/me: server/src/routes/authRoutes.js:12 -> protect (server/src/middleware/auth.js:7) -> authController.getMe (server/src/controllers/authController.js:14).
  >
  > Error-handling paths: asyncHandler.js, ApiError.js, errorHandler.js (Zod 400, Mongoose ValidationError/CastError 400, 11000 409, JWT/TokenExpired 401, 500), notFound.js (404).
  >
  > Verification: server/tests/auth.test.js:49, server/tests/setup.js."
- **What was independently verified**:
  - Verified at commit `0b3025e` using `Select-String` across `server/src/app.js`, `authRoutes.js`, `authValidator.js`, `authController.js`, `authService.js`, `auth.js`, and `tests/auth.test.js` — every file path, line number (`app.js:28`, `authRoutes.js:11-12`, `authValidator.js:22`, `authService.js:43`, `auth.js:7`, `auth.test.js:49`), and behavior matched the codebase.
  - Ran the full auth flow against a live server connected to MongoDB Atlas (`docs/verification/run-20261220-221145.txt`): `POST /api/auth/register` returned `201` with a JWT, `POST /api/auth/login` returned `200`, and `GET /api/auth/me` with the token returned `200` with the same user ID.
  - Ran the two error cases by hand with `curl.exe -i` (`docs/verification/manual-401-checks.txt`): wrong password returned `401` with `{"error":{"message":"Invalid email or password","details":null}}`, and `/api/auth/me` without a token returned `401` with `{"error":{"message":"Authentication required","details":null}}`.
  - Observed `RateLimit-Limit: 20` and `RateLimit-Remaining` headers on `POST /api/auth/login` and no rate-limit headers on `GET /api/auth/me`, confirming `authRateLimiter` applies only to auth routes as Code0 described.
  - Ran `npm test` in `server/`: all 5 suites, 26 tests passed.
- **Final outcome**: Useful and accurate trace. Code0 noted that the Code Graph was not indexed yet and fell back to direct file tracing, accurately mapping the full auth request lifecycle.

---

## Entry 2 — Checkpoint 2: Impact Analysis on Expense Model
- **Task**: Analyze the impact of adding a new optional `notes` field (string, max 500 chars) to the `Expense` model.
- **What I asked Code0**:
  > "If we add a new optional field `notes` (string, max 500 chars) to the `Expense` model in `server/src/models/Expense.js`, what files, validators, services, controllers, routes, and tests in `server/` would be affected or need updates? List every file and line/function where `Expense` or its fields are referenced."
- **What Code0 returned**:
  > "A new optional notes field mainly affects the Expense model and Zod create/update schemas. It can pass through the existing controller and service without controller changes.
  >
  > Directly affected files:
  > - `server/src/models/Expense.js` (L5, L47-48 indexes unchanged, L50/L52 exports unchanged)
  > - `server/src/validators/expenseValidator.js` (`createExpenseSchema` L6-25, `updateExpenseSchema` L27-47; `expenseIdParamSchema` L49-53 and `listExpensesSchema` L55-67 unchanged)
  > - `server/src/services/expenseService.js` (`createExpense` L24-33 spreads payload, `updateExpense` L104-120 uses `$set` with `runValidators: true`, `listExpenses` L35-91 & `getExpenseById` L93-102 return full docs)
  > - `server/src/controllers/expenseController.js` (L4-27: no changes needed)
  > - `server/src/routes/expenseRoutes.js` (L16-20: no changes needed)
  > - `server/src/app.js` (L32: no changes needed)
  > - `server/tests/expenses.test.js` (CRUD test L26-52 and validation test L61-76 should add `notes` cases)
  > - Indirect references: `server/src/services/categoryService.js` (L2, L21-34 `Expense.countDocuments()`)"
- **What was independently verified**:
  - Verified at commit `558690c` using `Select-String` across `server/src` and `server/tests` (`docs/verification/run-20261220-221145.txt`) and compared against Code0's list. Its direct-impact files (`Expense.js`, `expenseValidator.js`, `expenses.test.js`) and cited line numbers at commit `558690c` were accurate.
  - The search also surfaced `dashboardService.js` and `seed.js` (both added in later phases after Checkpoint 2). Opening them confirmed `dashboardService.js` builds `topExpenses` with `.populate('category', 'name').sort(...).limit(5)` and no `.select()` projection (so a new `notes` field would appear in dashboard output automatically), while `seed.js` builds each expense field by field (so an optional field wouldn't break seeding, though demo data wouldn't include it).
- **Final outcome**: Accurate and actionable impact analysis at commit `558690c`. Correctly identified that only `Expense.js`, `expenseValidator.js`, and `expenses.test.js` require edits, with one useful nuance from manual inspection: `notes` would also flow into the dashboard `topExpenses` response without any edit.

---

## Entry 3 — Checkpoint 3: Planning the Budgets Feature
- **Task**: Use Code0's planning workflow to design the Budgets feature before implementation, then compare the plan with the actual implementation.
- **What I asked Code0**:
  > "Create an implementation plan for the Budgets feature in SpendWise (`server/`):
  > 1. Monthly budget per category per user (already modeled in `server/src/models/Budget.js` with unique index on `{ user, category, month }`).
  > 2. Endpoints to create/upsert a budget, list budgets for a given `month` (`YYYY-MM`), and delete a budget (strictly scoped to the authenticated user).
  > 3. A budget status/summary endpoint for a given `month` that aggregates `Expense` spending per category and returns `spent`, `limit`, `remaining`, `percentUsed`, and flags categories over 80% (`isWarning`) and over 100% (`isOverBudget`).
  > 4. Zod validation, service/controller/route structure matching `expenses` and `categories`, and Jest + Supertest integration tests."
- **What Code0 returned**:
  > "Keep the existing server/src/models/Budget.js schema and unique index. Add server/src/validators/budgetValidator.js, server/src/services/budgetService.js, server/src/controllers/budgetController.js, and server/src/routes/budgetRoutes.js, then mount the router in server/src/app.js. Use the existing protect, validate, asyncHandler, and ApiError patterns used by categories and expenses.
  >
  > Expose these authenticated routes:
  > - PUT /api/budgets — upsert by the authenticated user, category, and month...
  > - GET /api/budgets?month=YYYY-MM — return only the authenticated user's budgets for that month...
  > - GET /api/budgets/status?month=YYYY-MM — aggregate the authenticated user's expenses over the UTC month interval [month start, next month start), grouped by category, and combine the totals with that user's budgets. Return one entry per budgeted category only; categories without budgets are omitted... Set isWarning only when usage is strictly greater than 80%, and isOverBudget only when it is strictly greater than 100%.
  > - DELETE /api/budgets/:id — delete only where both _id and authenticated user match.
  >
  > Update server/src/services/categoryService.js so a category with any budget cannot be deleted, preventing dangling budget references; preserve the existing 409 behavior for categories in use.
  > Add server/tests/budgets.test.js ... Modify server/tests/categories.test.js to cover the category-deletion guard."
- **What was independently verified**:
  - Compared Code0's plan against the implemented `server/src/services/budgetService.js`, `server/src/routes/budgetRoutes.js`, `server/src/validators/budgetValidator.js`, `server/src/services/categoryService.js`, and `server/tests/budgets.test.js`:
    1. `budgetRoutes.js` implements all 4 planned routes (`PUT /api/budgets`, `GET /api/budgets`, `GET /api/budgets/status`, `DELETE /api/budgets/:id`) and also aliases `POST /api/budgets` to `upsertBudget`.
    2. `budgetValidator.js` (`monthQuerySchema`) defaults `month` to the current UTC `YYYY-MM` via `getCurrentMonthUTC()` when omitted, rather than requiring `?month=` on every call.
    3. `budgetService.js` (`getBudgetStatus`) matches Code0's UTC `[start, end)` range, budgeted-categories-only omission, and strict `> 80` / `> 100` thresholds, and additionally includes `_id` and `month` on each status row while rounding `spent`, `remaining`, and `percentUsed` to 2 decimal places.
    4. `categoryService.js` implements the `Budget.countDocuments()` deletion guard (`409 Conflict`) and `categories.test.js` covers it as planned.
    5. Phase 3 also added `dashboardService.js` (`getDashboardSummary`), which reuses `budgetService.getMonthRangeUTC` and `budgetService.getBudgetStatus`.
  - Ran `npm test` (`jest --runInBand`), `npm run lint`, and `npm run format:check` in `server/`: **5/5 suites, 24/24 tests passed** (`auth`, `categories`, `expenses`, `budgets`, `dashboard`), lint & formatting clean.
- **Final outcome**: Very useful plan. Code0 caught the cross-entity category deletion guard (`Budget` referencing `Category`) before implementation, and its route/threshold design aligned cleanly with the codebase.

---

## Entry 4 — Checkpoint 4: Code Review of Expenses API
- **Task**: Review the Expenses API for bugs, edge cases, and authorization flaws, reproduce findings with failing tests, and fix verified issues.
- **What I asked Code0**:
  > "Review the SpendWise expenses API (`server/src/validators/expenseValidator.js`, `server/src/services/expenseService.js`, `server/src/controllers/expenseController.js`, `server/src/routes/expenseRoutes.js`, and `server/src/models/Expense.js`) for bugs, edge cases, validation gaps, date/timezone issues, pagination edge cases, or authorization flaws. For each finding, cite the exact file and line numbers and explain how to reproduce it."
- **What Code0 returned**:
  > "I found these validation and edge-case issues:
  > 1. Boolean amounts are silently accepted as numeric amounts — `server/src/validators/expenseValidator.js:8-13, 33`. Zod's number coercion converts `true` to `1`, which passes `.positive()`.
  > 2. The API and model disagree on the minimum amount — `server/src/validators/expenseValidator.js:8-13, 33`; `server/src/models/Expense.js:7-10`. Zod accepts > 0 while Mongoose requires `0.01`.
  > 3. Impossible calendar dates can be normalized instead of rejected — `server/src/validators/expenseValidator.js:22, 41, 59-60`; `server/src/services/expenseService.js:13-21, 51-63` (e.g. `2026-02-30` rolling over to March 2).
  > 4. Timezone behavior depends on the input form and server timezone.
  > 5. Reversed date ranges (`?startDate=2026-12-31&endDate=2026-01-01`) are accepted and return empty results instead of 400.
  > 6. Out-of-range pages (`?page=999`) return `page: 999, totalPages: 1, data: []`.
  > Authorization: I found no cross-user access flaw in these paths."
- **What was independently verified**:
  - Checked out pre-fix commit `2aac3f2`, applied the new regression test from `009a328` (`rejects boolean amounts, sub-cent amounts (< 0.01), and impossible calendar dates`), and ran `npx jest tests/expenses.test.js`: **FAILED as expected** (1 failed, 4 passed — `POST /api/expenses` with `amount: true` returned `201` instead of `400` at `tests/expenses.test.js:98`).
  - Checked out fix + test commits (`762ccbc` and `009a328`) implementing `strictAmountSchema`, `parseStrictDate`, `isValidCalendarDate`, and the `startDate > endDate` check, and ran `npx jest tests/expenses.test.js`: **5/5 tests passed**. Kept finding 6 (`?page=999` returning empty `data`) as standard REST pagination behavior.
  - Ran full `server/` suite (`npm test`, `npm run lint`, `npm run format:check`): **5/5 suites, 25/25 tests passed**, lint & formatting clean.
- **Final outcome**: High-value review. Three genuine validation bugs (boolean coercion, `0.01` min mismatch, calendar date rollover) and reversed date-range handling were reproduced with a failing test and fixed.

---

## Entry 5 — Checkpoint 5: Debugging / Refactor Investigation
- **Task**: Investigate duplicated category-ownership helper and budget limit validation inconsistencies, reproduce with failing tests, refactor, and verify.
- **What I asked Code0**:
  > "Investigate `server/src/services/expenseService.js`, `server/src/services/budgetService.js`, and `server/src/validators/budgetValidator.js` for:
  > 1. Duplicated category-ownership helper logic across services that should be extracted into a shared function.
  > 2. Any validation inconsistencies in `budgetValidator.js` compared to `expenseValidator.js` and `models/Budget.js` (e.g., `limit` coercion or minimum value).
  > Propose the minimal refactor and fix, and list the exact Jest test cases to verify both."
- **What Code0 returned**:
  > "The working tree is clean. The category-ownership helper is duplicated verbatim, and the budget limit validator is looser than both the expense validator and the Budget model.
  > Minimal refactor and fix:
  > 1. Extract `ensureUserCategory(userId, categoryId)` into a shared service helper, for example `server/src/services/categoryAccess.js`. Both `expenseService.js:6-12` and `budgetService.js:16-22` currently query the same `Category.findOne({ _id: categoryId, user: userId })` and throw the same 404.
  > 2. Reuse the strict money schema used by expenses (`expenseValidator.js:34-52`) for budget limits (`budgetValidator.js:21-26`). Prefer extracting it to a shared validator module rather than importing one endpoint's validator into another.
  > 3. Align the budget validation minimum and message with `models/Budget.js:20-24`: require at least `0.01`, not merely a positive value.
  > Focused Jest/Supertest cases: extend `expenses.test.js` ownership test for updating an expense to another user's category, add `budgets.test.js` cases for `0.01`, `'25.50'`, `true`, `null`, `''`, `0`, `0.001`, and an upsert regression check."
- **What was independently verified**:
  - Checked out pre-fix commit `57c6815`, applied the new regression test from `9cdc450` (`enforces strict numeric limits on budget upsert and preserves existing limit on invalid update`), and ran `npx jest tests/budgets.test.js`: **FAILED as expected** (1 failed, 3 passed — `PUT /api/budgets` with `limit: true` returned `200` instead of `400` at `tests/budgets.test.js:202`).
  - Checked out refactor + test commits (`6d3f4e9` and `9cdc450`) extracting `server/src/services/categoryAccess.js` (`ensureUserCategory`) and `server/src/validators/common.js` (`createStrictMoneySchema`, `objectIdRegex`), updating `expenseService.js`, `budgetService.js`, `expenseValidator.js`, and `budgetValidator.js`, and ran `npx jest tests/budgets.test.js`: **4/4 tests passed**.
  - Ran full `server/` suite (`npm test`, `npm run lint`, `npm run format:check`): **5/5 suites, 26/26 tests passed**, lint & formatting clean.
- **Final outcome**: Clean, accurate refactor and bug fix. Eliminated service/validator duplication and closed the `budgetValidator.js` boolean/sub-cent coercion gap.
