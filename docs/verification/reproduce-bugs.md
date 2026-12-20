# Reproducing Code0 Bug Findings (Entries 4 & 5)

This guide lets you re-create the failing-test-before-fix sequence for the bugs identified during Code0 Checkpoints 4 and 5 using real commits from `git log`.

> **Tip**: Run these commands in a clean working tree (or a temporary branch) and return to `master` when finished with `git checkout master && git reset --hard`.

---

## Entry 4 — Expense Validation Edge Cases (Checkpoint 4)

- **Pre-fix commit**: `2aac3f2` (`docs: add checkpoint 4 expenses API review brief`)
- **Fix commit**: `762ccbc` (`fix: reject boolean amounts, sub-cent amounts, impossible dates, and reversed ranges`)
- **Test commit**: `009a328` (`test: cover expense validation edge cases from Code0 review`)

### Steps to Reproduce
1. Check out the pre-fix state in detached HEAD:
   ```bash
   git checkout 2aac3f2
   ```
2. Apply only the regression test added in `009a328`:
   ```bash
   git show 009a328 -- server/tests/expenses.test.js | git apply
   ```
3. Run the expenses test suite:
   ```bash
   cd server && npx jest tests/expenses.test.js
   ```
4. **Expected Failure**:
   The test `rejects boolean amounts, sub-cent amounts (< 0.01), and impossible calendar dates` fails because `POST /api/expenses` with `"amount": true` returns HTTP `201` (coerced to `1`) instead of HTTP `400`.
5. **Verify the Fix**:
   Restore the working tree and check out the fix + test commits:
   ```bash
   cd .. && git checkout -- server/tests/expenses.test.js
   git checkout 009a328
   cd server && npx jest tests/expenses.test.js
   ```
   All 5 tests in `tests/expenses.test.js` pass.

---

## Entry 5 — Budget Limit Coercion & Duplicated Ownership Helper (Checkpoint 5)

- **Pre-fix commit**: `57c6815` (`docs: add architecture, interview notes, and checkpoint 5 brief`)
- **Refactor/fix commit**: `6d3f4e9` (`refactor: share ensureUserCategory helper and strict money validator`)
- **Test commit**: `9cdc450` (`test: add strict budget limit and cross-user category update tests`)

### Steps to Reproduce
1. Check out the pre-fix state in detached HEAD:
   ```bash
   git checkout 57c6815
   ```
2. Apply only the regression test added in `9cdc450`:
   ```bash
   git show 9cdc450 -- server/tests/budgets.test.js | git apply
   ```
3. Run the budgets test suite:
   ```bash
   cd server && npx jest tests/budgets.test.js
   ```
4. **Expected Failure**:
   The test `enforces strict numeric limits on budget upsert and preserves existing limit on invalid update` fails because `PUT /api/budgets` with `"limit": true` returns HTTP `200` (coerced to `1`) instead of HTTP `400`.
5. **Verify the Fix**:
   Restore the working tree and check out the refactor + test commits:
   ```bash
   cd .. && git checkout -- server/tests/budgets.test.js
   git checkout 9cdc450
   cd server && npx jest tests/budgets.test.js
   ```
   All 4 tests in `tests/budgets.test.js` pass.

---

## Return to `master`
```bash
cd .. && git checkout master
```
