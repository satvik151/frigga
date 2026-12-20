import { formatCurrency } from '../utils/format';

export default function BudgetProgress({ item, onDelete }) {
  const { _id, category, spent, limit, remaining, percentUsed, isWarning, isOverBudget } = item;

  const statusClass = isOverBudget ? 'over' : isWarning ? 'warning' : 'normal';
  const clampedWidth = Math.min(Math.max(percentUsed, 0), 100);

  return (
    <div className="budget-item" data-testid={`budget-progress-${category?.name || _id}`}>
      <div className="budget-header">
        <div>
          <strong>{category?.name || 'Category'}</strong>{' '}
          {isOverBudget ? (
            <span className="badge badge-danger">Over Budget</span>
          ) : isWarning ? (
            <span className="badge badge-warning">Near Limit</span>
          ) : (
            <span className="badge badge-success">On Track</span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            {formatCurrency(spent)} / {formatCurrency(limit)} ({percentUsed}%)
          </span>
          {onDelete && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => onDelete(_id)}
              aria-label={`Delete ${category?.name || 'category'} budget`}
            >
              Delete
            </button>
          )}
        </div>
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={Math.round(percentUsed)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${category?.name || 'Category'} budget usage`}
      >
        <div className={`progress-fill ${statusClass}`} style={{ width: `${clampedWidth}%` }} />
      </div>

      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
        {remaining >= 0
          ? `${formatCurrency(remaining)} remaining`
          : `${formatCurrency(Math.abs(remaining))} over limit`}
      </div>
    </div>
  );
}
