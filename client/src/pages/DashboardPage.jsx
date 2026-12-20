import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import { api } from '../api/client';
import BudgetProgress from '../components/BudgetProgress';
import { formatCurrency, formatDate, getCurrentMonth } from '../utils/format';

export default function DashboardPage() {
  const [month, setMonth] = useState(getCurrentMonth);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    api
      .get(`/dashboard?month=${encodeURIComponent(month)}`)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load dashboard');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [month]);

  const topCategory = data?.spendByCategory?.[0];
  const alertCount = (data?.budgetStatus || []).filter((b) => b.isWarning || b.isOverBudget).length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Monthly spending overview and budget health</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <label htmlFor="dashboard-month" className="stat-label">
            Month
          </label>
          <input
            id="dashboard-month"
            type="month"
            className="input"
            style={{ width: 'auto' }}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
          <Link to="/expenses/new" className="btn btn-primary">
            + Add Expense
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="card empty-state" role="status" aria-live="polite">
          Loading dashboard...
        </div>
      ) : data ? (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Total Spent ({data.month})</div>
              <div className="stat-value">{formatCurrency(data.totalSpent)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Transactions</div>
              <div className="stat-value">{data.expenseCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Top Category</div>
              <div className="stat-value" style={{ fontSize: '1.3rem' }}>
                {topCategory
                  ? `${topCategory.categoryName} (${formatCurrency(topCategory.total)})`
                  : '—'}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Budget Alerts</div>
              <div className="stat-value">{alertCount}</div>
            </div>
          </div>

          <div className="charts-grid">
            <div className="card">
              <h2 className="card-title">Spend by Category</h2>
              {data.spendByCategory.length === 0 ? (
                <div className="empty-state">No expenses recorded for {data.month}.</div>
              ) : (
                <div style={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer>
                    <BarChart data={data.spendByCategory}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="categoryName" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip formatter={(value) => formatCurrency(value)} />
                      <Bar dataKey="total" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="card">
              <h2 className="card-title">Daily Spend Trend</h2>
              {data.dailyTrend.length === 0 ? (
                <div className="empty-state">No daily trend data for {data.month}.</div>
              ) : (
                <div style={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer>
                    <AreaChart data={data.dailyTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="date" fontSize={11} />
                      <YAxis fontSize={12} />
                      <Tooltip formatter={(value) => formatCurrency(value)} />
                      <Area
                        type="monotone"
                        dataKey="total"
                        stroke="#4f46e5"
                        fill="#eef2ff"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          <div className="two-col-grid">
            <div className="card">
              <div className="page-header" style={{ marginBottom: '0.75rem' }}>
                <h2 className="card-title" style={{ margin: 0 }}>
                  Top 5 Expenses
                </h2>
                <Link to="/expenses" className="btn btn-ghost btn-sm">
                  View all
                </Link>
              </div>
              {data.topExpenses.length === 0 ? (
                <div className="empty-state">No expenses yet this month.</div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Description</th>
                        <th>Category</th>
                        <th>Date</th>
                        <th>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.topExpenses.map((exp) => (
                        <tr key={exp._id}>
                          <td>{exp.description}</td>
                          <td>
                            <span className="badge">{exp.category?.name || 'Other'}</span>
                          </td>
                          <td>{formatDate(exp.date)}</td>
                          <td>
                            <strong>{formatCurrency(exp.amount)}</strong>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="card">
              <div className="page-header" style={{ marginBottom: '0.75rem' }}>
                <h2 className="card-title" style={{ margin: 0 }}>
                  Budget Status
                </h2>
                <Link to="/budgets" className="btn btn-ghost btn-sm">
                  Manage budgets
                </Link>
              </div>
              {data.budgetStatus.length === 0 ? (
                <div className="empty-state">
                  No budgets set for {data.month}. <Link to="/budgets">Set a monthly budget</Link>
                </div>
              ) : (
                <div>
                  {data.budgetStatus.map((item) => (
                    <BudgetProgress key={item._id} item={item} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
