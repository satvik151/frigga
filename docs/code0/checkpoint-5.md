# Code0 Checkpoint 5 — Debugging & Refactor Investigation

## Goal
Use Code0 (`frigga.code0`) to investigate a genuine rough spot in the backend (`server/src/`) and propose a clean refactor + bug fix, then confirm with tests.

## Which Code0 Feature to Use
- **Debugging / Refactoring Analysis** in Code0 Chat (with `@workspace`).

## Exact Question to Ask Code0
> "Investigate `server/src/services/expenseService.js`, `server/src/services/budgetService.js`, and `server/src/validators/budgetValidator.js` for:
> 1. Duplicated category-ownership helper logic across services that should be extracted into a shared function.
> 2. Any validation inconsistencies in `budgetValidator.js` compared to `expenseValidator.js` and `models/Budget.js` (e.g., `limit` coercion or minimum value).
>
> Propose the minimal refactor and fix, and list the exact Jest test cases to verify both."

## Verification Checklist
1. Confirm the duplicated `ensureUserCategory` function in `expenseService.js` and `budgetService.js`.
2. Confirm whether `budgetValidator.js` still uses `z.coerce.number().positive()` (allowing `limit: true` or `limit: 0.001`).
3. Add a failing test in `server/tests/budgets.test.js` for `limit: true` and `limit: 0.001`, extract the shared helper, fix `budgetValidator.js`, and run `cd server && npm test && npm run lint`.

## Paste Back Here
- What Code0 returned (verbatim)
- Any screenshot paths if captured
