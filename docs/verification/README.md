# Candidate Verification Guide

Run one of the verification scripts from the repository root while your local backend server (`http://localhost:5000`) and MongoDB are running:

- **macOS / Linux / Git Bash**:
  ```bash
  bash scripts/verify.sh
  ```
- **Windows PowerShell**:
  ```powershell
  .\scripts\verify.ps1
  ```

Each run writes a timestamped report to `docs/verification/run-<date>.txt` containing the current commit hash and the output of five checks:

## What Each Check Proves

1. **Checkpoint 1 — Auth Flow (`curl` / HTTP)**:
   - Sends `POST /api/auth/register`, `POST /api/auth/login` (valid and invalid password), and `GET /api/auth/me` (with and without JWT).
   - **Proves**: Your running Express server, MongoDB connection, bcrypt password hashing, JWT issuance, `protect` middleware, and `{ error: { message, details } }` error responses all work end to end.

2. **Checkpoint 2 — Expense References (`rg` / `Select-String`)**:
   - Searches `server/src/` and `server/tests/` for every occurrence of `Expense` and `paymentMethod`.
   - **Proves**: The exact files and line numbers that would be touched if a new field were added to the `Expense` model, allowing you to compare Code0's impact analysis against the real codebase.

3. **Git History (`git log --oneline`)**:
   - Prints the full commit history of the repository.
   - **Proves**: Development progressed incrementally using conventional commits (`chore:`, `feat:`, `fix:`, `test:`, `refactor:`, `docs:`).

4. **Backend Suite (`server/`: `npm test`, `npm run lint`, `npm run format:check`)**:
   - Runs Jest + Supertest against `mongodb-memory-server`, ESLint, and Prettier.
   - **Proves**: Auth, categories, expenses, budgets, dashboard aggregations, ownership isolation, and validation edge cases all pass cleanly and follow consistent code style.

5. **Frontend Suite (`client/`: `npm test`, `npm run lint`, `npm run format:check`)**:
   - Runs Vitest + React Testing Library, ESLint, and Prettier.
   - **Proves**: Client-side validation on Login and Expense forms and `BudgetProgress` threshold rendering pass cleanly and follow consistent code style.
