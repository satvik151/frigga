# Code0 Checkpoint 4 — Code Review of the Expenses API

## Goal
Use Code0 (`frigga.code0`) to review the SpendWise Expenses API (`server/src/validators/expenseValidator.js`, `server/src/services/expenseService.js`, `server/src/controllers/expenseController.js`, `server/src/routes/expenseRoutes.js`) for bugs, edge cases, and security/validation gaps.

## Which Code0 Feature to Use
- **Code Review / Bug & Edge-Case Analysis** in Code0 Chat (with `@workspace`).

## Exact Question to Ask Code0
> "Review the SpendWise expenses API (`server/src/validators/expenseValidator.js`, `server/src/services/expenseService.js`, `server/src/controllers/expenseController.js`, `server/src/routes/expenseRoutes.js`, and `server/src/models/Expense.js`) for bugs, edge cases, validation gaps, date/timezone issues, pagination edge cases, or authorization flaws. For each finding, cite the exact file and line numbers and explain how to reproduce it."

## Candidate Verification Checklist (Reproduce Before Fixing)
For every finding Code0 reports:
1. **Verify the code location** in `server/src/` to confirm whether the issue actually exists.
2. **Write a failing Jest + Supertest test** in `server/tests/expenses.test.js` that reproduces the bug/edge case BEFORE editing any implementation file.
3. **Run `cd server && npm test`** to confirm the new test fails for the expected reason.
4. **Fix the issue** in `server/src/` and re-run `npm test` to confirm all tests pass.
5. **If Code0 reports a false positive**, verify why it is not a bug and document that honestly.

## Paste Back Here
- What Code0 returned (verbatim)
- Any screenshot paths if captured
