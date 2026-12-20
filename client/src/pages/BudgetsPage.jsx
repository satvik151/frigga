import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import BudgetProgress from '../components/BudgetProgress';
import { getCurrentMonth } from '../utils/format';

export default function BudgetsPage() {
  const [month, setMonth] = useState(getCurrentMonth);
  const [categories, setCategories] = useState([]);
  const [budgetStatus, setBudgetStatus] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [limit, setLimit] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => {
        const list = res.data || [];
        setCategories(list);
        if (list.length > 0) {
          setSelectedCategory((prev) => prev || list[0]._id);
        }
      })
      .catch(() => {});
  }, []);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setServerError('');
    try {
      const res = await api.get(`/budgets/status?month=${encodeURIComponent(month)}`);
      setBudgetStatus(res.data || []);
    } catch (err) {
      setServerError(err.message || 'Failed to load budgets');
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  async function handleSubmit(e) {
    e.preventDefault();
    setFieldError('');
    setServerError('');

    const numLimit = Number(limit);
    if (!selectedCategory) {
      setFieldError('Please select a category');
      return;
    }
    if (!limit || Number.isNaN(numLimit) || numLimit <= 0) {
      setFieldError('Budget limit must be greater than 0');
      return;
    }

    setSubmitting(true);
    try {
      await api.put('/budgets', {
        category: selectedCategory,
        month,
        limit: numLimit,
      });
      setLimit('');
      await loadStatus();
    } catch (err) {
      setServerError(err.message || 'Failed to save budget');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(budgetId) {
    setServerError('');
    try {
      await api.delete(`/budgets/${budgetId}`);
      await loadStatus();
    } catch (err) {
      setServerError(err.message || 'Failed to delete budget');
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Budgets</h1>
          <p className="page-subtitle">Set monthly category limits and monitor spending alerts</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <label htmlFor="budget-month" className="stat-label">
            Month
          </label>
          <input
            id="budget-month"
            type="month"
            className="input"
            style={{ width: 'auto' }}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </div>
      </div>

      {serverError && (
        <div className="alert alert-error" role="alert">
          {serverError}
        </div>
      )}

      <div className="two-col-grid">
        <div className="card" style={{ alignSelf: 'start' }}>
          <h2 className="card-title">Set or Update Monthly Budget</h2>
          <form className="form-grid" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="budget-category">Category</label>
              <select
                id="budget-category"
                className="select"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="">Select category</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="budget-limit">Monthly Limit ($)</label>
              <input
                id="budget-limit"
                type="number"
                step="0.01"
                min="0.01"
                className="input"
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
                placeholder="300"
              />
            </div>

            {fieldError && <span className="field-error">{fieldError}</span>}

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save Budget'}
            </button>
          </form>
        </div>

        <div className="card">
          <h2 className="card-title">Budget Progress ({month})</h2>
          {loading ? (
            <div className="empty-state" role="status" aria-live="polite">
              Loading budgets...
            </div>
          ) : budgetStatus.length === 0 ? (
            <div className="empty-state">
              No budgets configured for {month}. Use the form to add one.
            </div>
          ) : (
            <div>
              {budgetStatus.map((item) => (
                <BudgetProgress key={item._id} item={item} onDelete={handleDelete} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
