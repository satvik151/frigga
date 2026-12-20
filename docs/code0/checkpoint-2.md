# Code0 Checkpoint 2 — Impact Analysis on the Expense Model

## Goal
Use Code0 (`frigga.code0`) to perform an impact analysis before adding a new field (for example, `notes` or `tags` or `merchant`) to the `Expense` Mongoose model.

## Which Code0 Feature to Use
- **Impact Analysis / Dependency Graph / Code Search** in Code0 Chat (with `@workspace`).

## Exact Question to Ask Code0
> "If we add a new optional field `notes` (string, max 500 chars) to the `Expense` model in `server/src/models/Expense.js`, what files, validators, services, controllers, routes, and tests in `server/` would be affected or need updates? List every file and line/function where `Expense` or its fields are referenced."

## Candidate Verification Checklist (Run Yourself)
After Code0 answers, verify its list against the actual codebase using `rg` (or PowerShell `Select-String`):

1. **Find every import/reference to `Expense` in `server/`**:
   - PowerShell:
     ```powershell
     Select-String -Path server/src/**/*.js, server/tests/*.js -Pattern "Expense"
     ```
   - `rg`:
     ```bash
     rg -n "Expense" server/src server/tests
     ```

2. **Find every place expense fields (`amount`, `category`, `description`, `date`, `paymentMethod`) are validated, projected, or tested**:
   - PowerShell:
     ```powershell
     Select-String -Path server/src/**/*.js, server/tests/*.js -Pattern "paymentMethod"
     ```
   - `rg`:
     ```bash
     rg -n "paymentMethod" server/src server/tests
     ```

3. **Check whether Code0 caught all of these**:
   - `server/src/models/Expense.js` (Mongoose schema definition)
   - `server/src/validators/expenseValidator.js` (`createExpenseSchema`, `updateExpenseSchema`, and optionally `listExpensesSchema` if searchable/filterable)
   - `server/src/services/expenseService.js` (`createExpense`, `updateExpense`, `listExpenses` search if applicable)
   - `server/tests/expenses.test.js` (CRUD & validation tests)
   - Check if Code0 missed any file or invented a file that doesn't exist yet (e.g., frontend or budget/dashboard files that haven't been built yet).

4. **Paste back here**:
   - What Code0 returned (verbatim)
   - Any screenshot paths if captured
