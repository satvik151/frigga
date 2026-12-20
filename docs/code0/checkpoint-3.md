# Code0 Checkpoint 3 — Planning the Budgets Feature

## Goal
Before implementing Phase 3 (Budgets + Dashboard aggregation), use Code0's (`frigga.code0`) planning workflow to design the Budgets feature, then compare Code0's plan with the actual implementation.

## Which Code0 Feature to Use
- **Planning Workflow / Plan Mode** in Code0.

## Exact Question / Prompt to Give Code0
> "Create an implementation plan for the Budgets feature in SpendWise (`server/`):
> 1. Monthly budget per category per user (already modeled in `server/src/models/Budget.js` with unique index on `{ user, category, month }`).
> 2. Endpoints to create/upsert a budget, list budgets for a given `month` (`YYYY-MM`), and delete a budget (strictly scoped to the authenticated user).
> 3. A budget status/summary endpoint for a given `month` that aggregates `Expense` spending per category and returns `spent`, `limit`, `remaining`, `percentUsed`, and flags categories over 80% (`isWarning`) and over 100% (`isOverBudget`).
> 4. Zod validation, service/controller/route structure matching `expenses` and `categories`, and Jest + Supertest integration tests.
>
> List the files to create/modify, the exact API routes and response shapes, edge cases to handle, and test cases."

## Candidate Verification Checklist
1. Save or copy Code0's full generated plan.
2. Paste Code0's plan here (and any screenshot paths if you took screenshots).
3. After Phase 3 is implemented, we will compare Code0's plan against the actual files, endpoints, aggregation logic, and tests, and record any real differences in `docs/CODE0_LOG.md`.
