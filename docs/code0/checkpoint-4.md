# Code0 Checkpoint 4 — Prompt and Verification Plan (Expenses API Review)

## Objective
Use Code0 (`frigga.code0`) to review the SpendWise Expenses API for bugs, edge cases, validation gaps, and authorization flaws.

## Code0 Feature
- **Code Review / Bug & Edge-Case Analysis** in Code0 Chat (with `@workspace`).

## Prompt
> "Review the SpendWise expenses API (`server/src/validators/expenseValidator.js`, `server/src/services/expenseService.js`, `server/src/controllers/expenseController.js`, `server/src/routes/expenseRoutes.js`, and `server/src/models/Expense.js`) for bugs, edge cases, validation gaps, date/timezone issues, pagination edge cases, or authorization flaws. For each finding, cite the exact file and line numbers and explain how to reproduce it."

## Verification Plan
1. Inspect each reported file and line number to confirm whether the finding exists.
2. Write a failing Jest + Supertest test in `server/tests/expenses.test.js` that reproduces each confirmed bug before modifying implementation files (see `docs/verification/reproduce-bugs.md`).
3. Run `cd server && npm test` to confirm the new test fails.
4. Apply the fix in `server/src/` and re-run `npm test` and `npm run lint` to confirm all tests pass.
5. Document any intentional behavior or false positives honestly in `docs/CODE0_LOG.md`.
