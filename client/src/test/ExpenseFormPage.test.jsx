import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ExpenseFormPage from '../pages/ExpenseFormPage';

const mockGet = vi.fn();
const mockPost = vi.fn();

vi.mock('../api/client', () => ({
  api: {
    get: (...args) => mockGet(...args),
    post: (...args) => mockPost(...args),
    put: vi.fn(),
  },
}));

describe('ExpenseFormPage validation', () => {
  beforeEach(() => {
    mockGet.mockReset();
    mockPost.mockReset();
    mockGet.mockResolvedValue({
      data: [
        { _id: 'cat1', name: 'Food' },
        { _id: 'cat2', name: 'Transport' },
      ],
    });
  });

  it('validates positive amount and non-empty description before submitting', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/expenses/new']}>
        <Routes>
          <Route path="/expenses/new" element={<ExpenseFormPage />} />
        </Routes>
      </MemoryRouter>
    );

    const amountInput = await screen.findByLabelText(/amount/i);
    await user.type(amountInput, '-5');
    await user.click(screen.getByRole('button', { name: /save expense/i }));

    expect(screen.getByText(/amount must be greater than 0/i)).toBeInTheDocument();
    expect(screen.getByText(/description is required/i)).toBeInTheDocument();
    expect(mockPost).not.toHaveBeenCalled();
  });

  it('submits valid expense payload', async () => {
    mockPost.mockResolvedValue({ data: { _id: 'exp1' } });
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/expenses/new']}>
        <Routes>
          <Route path="/expenses/new" element={<ExpenseFormPage />} />
          <Route path="/expenses" element={<div>Expenses List</div>} />
        </Routes>
      </MemoryRouter>
    );

    const amountInput = await screen.findByLabelText(/amount/i);
    await user.type(amountInput, '42.50');
    await user.type(screen.getByLabelText(/description/i), 'Lunch with team');
    await user.click(screen.getByRole('button', { name: /save expense/i }));

    expect(mockPost).toHaveBeenCalledWith(
      '/expenses',
      expect.objectContaining({
        amount: 42.5,
        category: 'cat1',
        description: 'Lunch with team',
        paymentMethod: 'card',
      })
    );
    expect(await screen.findByText('Expenses List')).toBeInTheDocument();
  });
});
