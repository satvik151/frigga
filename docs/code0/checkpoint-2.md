# Code0 Checkpoint 2 — Prompt and Verification Plan (Expense Impact Analysis)

## Objective
Perform an impact analysis with Code0 (`frigga.code0`) before adding a new field (`notes`) to the `Expense` Mongoose model.

## Code0 Feature
- **Impact Analysis / Dependency Graph / Code Search** in Code0 Chat (with `@workspace`).

## Prompt
> "If we add a new optional field `notes` (string, max 500 chars) to the `Expense` model in `server/src/models/Expense.js`, what files, validators, services, controllers, routes, and tests in `server/` would be affected or need updates? List every file and line/function where `Expense` or its fields are referenced."

## Verification Plan
1. Search the codebase for every reference to `Expense` and `paymentMethod` (automated via `scripts/verify.sh` or `scripts/verify.ps1`):
   - `rg -n "Expense" server/src server/tests` (or PowerShell `Select-String`)
   - `rg -n "paymentMethod" server/src server/tests`
2. Cross-check Code0's list against the search results:
   - `server/src/models/Expense.js` (schema definition)
   - `server/src/validators/expenseValidator.js` (`createExpenseSchema`, `updateExpenseSchema`)
   - `server/src/services/expenseService.js` (`createExpense`, `updateExpense`, `listExpenses`, `getExpenseById`)
   - `server/src/services/categoryService.js` (`Expense.countDocuments`)
   - `server/tests/expenses.test.js` (CRUD and validation coverage)
