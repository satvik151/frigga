import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import BudgetProgress from '../components/BudgetProgress';

describe('BudgetProgress', () => {
  it('renders On Track state when usage is <= 80%', () => {
    render(
      <BudgetProgress
        item={{
          _id: 'b1',
          category: { _id: 'c1', name: 'Food' },
          spent: 50,
          limit: 100,
          remaining: 50,
          percentUsed: 50,
          isWarning: false,
          isOverBudget: false,
        }}
      />
    );

    expect(screen.getByText('Food')).toBeInTheDocument();
    expect(screen.getByText('On Track')).toBeInTheDocument();
    expect(screen.getByText(/\$50\.00 remaining/i)).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');
  });

  it('renders Near Limit warning state when usage > 80% and <= 100%', () => {
    render(
      <BudgetProgress
        item={{
          _id: 'b2',
          category: { _id: 'c2', name: 'Transport' },
          spent: 90,
          limit: 100,
          remaining: 10,
          percentUsed: 90,
          isWarning: true,
          isOverBudget: false,
        }}
      />
    );

    expect(screen.getByText('Near Limit')).toBeInTheDocument();
    expect(screen.getByText(/\$10\.00 remaining/i)).toBeInTheDocument();
  });

  it('renders Over Budget danger state when usage > 100%', () => {
    render(
      <BudgetProgress
        item={{
          _id: 'b3',
          category: { _id: 'c3', name: 'Entertainment' },
          spent: 135,
          limit: 100,
          remaining: -35,
          percentUsed: 135,
          isWarning: true,
          isOverBudget: true,
        }}
      />
    );

    expect(screen.getByText('Over Budget')).toBeInTheDocument();
    expect(screen.getByText(/\$35\.00 over limit/i)).toBeInTheDocument();
    expect(screen.getByRole('progressbar').firstChild).toHaveStyle({ width: '100%' });
  });
});
