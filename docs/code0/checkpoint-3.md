# Code0 Checkpoint 3 — Prompt and Verification Plan (Budgets Planning)

## Objective
Use Code0's (`frigga.code0`) planning workflow to design the Budgets feature prior to implementation, then compare the generated plan against the final implementation.

## Code0 Feature
- **Planning Workflow / Plan Mode** in Code0.

## Prompt
> "Create an implementation plan for the Budgets feature in SpendWise (`server/`):
> 1. Monthly budget per category per user (already modeled in `server/src/models/Budget.js` with unique index on `{ user, category, month }`).
> 2. Endpoints to create/upsert a budget, list budgets for a given `month` (`YYYY-MM`), and delete a budget (strictly scoped to the authenticated user).
> 3. A budget status/summary endpoint for a given `month` that aggregates `Expense` spending per category and returns `spent`, `limit`, `remaining`, `percentUsed`, and flags categories over 80% (`isWarning`) and over 100% (`isOverBudget`).
> 4. Zod validation, service/controller/route structure matching `expenses` and `categories`, and Jest + Supertest integration tests.
>
> List the files to create/modify, the exact API routes and response shapes, edge cases to handle, and test cases."

## Verification Plan
1. Review Code0's proposed routes, response shapes, and edge-case guards (such as blocking deletion of categories referenced by budgets).
2. Compare the generated plan against the implemented files in `server/src/validators/budgetValidator.js`, `server/src/services/budgetService.js`, `server/src/controllers/budgetController.js`, `server/src/routes/budgetRoutes.js`, `server/src/services/categoryService.js`, and `server/tests/budgets.test.js`.
3. Record real differences between the plan and the implementation in `docs/CODE0_LOG.md`.
