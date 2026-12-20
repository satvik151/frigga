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
  - Ran `npm test` (`jest --runInBand`) in `server/`: 10/10 tests in `tests/auth.test.js` passed.
  - Live `curl` / Postman verification against local MongoDB: *to verify by candidate*.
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
  - Verified at commit `558690c` using `Select-String -Pattern "Expense"` across `server/src/` and `server/tests/`.
  - Confirmed all cited file paths, line numbers (`Expense.js:5,47-48,50,52`, `expenseValidator.js:6,27,49,55`, `expenseService.js:24,35,93,104`, `expenseRoutes.js:16-20`, `app.js:32`, `categoryService.js:2,27`), and pass-through behavior in `expenseService.js` and `expenseController.js`.
  - Candidate's own local `Select-String` / `rg` run: *to verify by candidate* (verified here by assistant).
- **Final outcome**: Accurate and actionable impact analysis. Correctly identified that only `Expense.js`, `expenseValidator.js`, and `expenses.test.js` would require edits while controller/route/service pass-through remains intact.

---

## Entry 3 — Checkpoint 3: Planning the Budgets Feature
- **Task**: Plan budgets feature with Code0 planning workflow
- **What I asked Code0**: PENDING
- **What Code0 returned**: PENDING
- **What was independently verified**: PENDING
- **Final outcome**: PENDING

---

## Entry 4 — Checkpoint 4: Code Review of Expenses API
- **Task**: Review expenses API for bugs and edge cases
- **What I asked Code0**: PENDING
- **What Code0 returned**: PENDING
- **What was independently verified**: PENDING
- **Final outcome**: PENDING

---

## Entry 5 — Checkpoint 5: Debugging / Refactor Investigation
- **Task**: Investigate a real issue or refactor candidate
- **What I asked Code0**: PENDING
- **What Code0 returned**: PENDING
- **What was independently verified**: PENDING
- **Final outcome**: PENDING
