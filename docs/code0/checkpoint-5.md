# Code0 Checkpoint 5 — Prompt and Verification Plan (Debugging & Refactor)

## Objective
Use Code0 (`frigga.code0`) to investigate duplicated service/validator logic and budget limit validation inconsistencies, then confirm the refactor and fix with tests.

## Code0 Feature
- **Debugging / Refactoring Analysis** in Code0 Chat (with `@workspace`).

## Prompt
> "Investigate `server/src/services/expenseService.js`, `server/src/services/budgetService.js`, and `server/src/validators/budgetValidator.js` for:
> 1. Duplicated category-ownership helper logic across services that should be extracted into a shared function.
> 2. Any validation inconsistencies in `budgetValidator.js` compared to `expenseValidator.js` and `models/Budget.js` (e.g., `limit` coercion or minimum value).
>
> Propose the minimal refactor and fix, and list the exact Jest test cases to verify both."

## Verification Plan
1. Confirm the duplicated `ensureUserCategory` helper in `expenseService.js` and `budgetService.js`.
2. Confirm whether `budgetValidator.js` accepts boolean/sub-cent values (`true`, `0.001`).
3. Reproduce the validation gap with a failing test in `server/tests/budgets.test.js` (see `docs/verification/reproduce-bugs.md`).
4. Extract shared helpers (`server/src/services/categoryAccess.js` and `server/src/validators/common.js`), update `budgetValidator.js`, and run `cd server && npm test && npm run lint`.
