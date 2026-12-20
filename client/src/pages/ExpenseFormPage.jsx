import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';

export default function ExpenseFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadInitial() {
      setLoading(true);
      setServerError('');
      try {
        const catsRes = await api.get('/categories');
        const catList = catsRes.data || [];
        if (cancelled) return;
        setCategories(catList);

        if (isEdit) {
          const expRes = await api.get(`/expenses/${id}`);
          const exp = expRes.data;
          if (cancelled) return;
          setAmount(String(exp.amount));
          setCategory(exp.category?._id || exp.category || '');
          setDescription(exp.description || '');
          setDate(exp.date ? new Date(exp.date).toISOString().slice(0, 10) : '');
          setPaymentMethod(exp.paymentMethod || 'card');
        } else if (catList.length > 0) {
          setCategory(catList[0]._id);
        }
      } catch (err) {
        if (!cancelled) {
          setServerError(err.message || 'Failed to load form data');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadInitial();
    return () => {
      cancelled = true;
    };
  }, [id, isEdit]);

  function validateForm() {
    const errors = {};
    const numAmount = Number(amount);
    if (!amount || Number.isNaN(numAmount) || numAmount <= 0) {
      errors.amount = 'Amount must be greater than 0';
    }
    if (!category) {
      errors.category = 'Category is required';
    }
    if (!description.trim()) {
      errors.description = 'Description is required';
    } else if (description.trim().length > 200) {
      errors.description = 'Description must be at most 200 characters';
    }
    if (!date) {
      errors.date = 'Date is required';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    if (!validateForm()) return;

    setSubmitting(true);
    const payload = {
      amount: Number(amount),
      category,
      description: description.trim(),
      date,
      paymentMethod,
    };

    try {
      if (isEdit) {
        await api.put(`/expenses/${id}`, payload);
      } else {
        await api.post('/expenses', payload);
      }
      navigate('/expenses');
    } catch (err) {
      setServerError(err.message || 'Failed to save expense');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{isEdit ? 'Edit Expense' : 'Add Expense'}</h1>
          <p className="page-subtitle">
            {isEdit ? 'Update expense details' : 'Record a new transaction'}
          </p>
        </div>
        <Link to="/expenses" className="btn btn-secondary">
          Back to Expenses
        </Link>
      </div>

      <div className="card" style={{ maxWidth: 640 }}>
        {serverError && (
          <div className="alert alert-error" role="alert">
            {serverError}
          </div>
        )}

        {loading ? (
          <div className="empty-state" role="status" aria-live="polite">
            Loading form...
          </div>
        ) : (
          <form className="form-grid" onSubmit={handleSubmit} noValidate>
            <div className="form-row">
              <div className="field">
                <label htmlFor="exp-amount">Amount ($)</label>
                <input
                  id="exp-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="input"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="25.50"
                />
                {fieldErrors.amount && <span className="field-error">{fieldErrors.amount}</span>}
              </div>

              <div className="field">
                <label htmlFor="exp-category">Category</label>
                <select
                  id="exp-category"
                  className="select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="">Select category</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {fieldErrors.category && (
                  <span className="field-error">{fieldErrors.category}</span>
                )}
              </div>
            </div>

            <div className="field">
              <label htmlFor="exp-description">Description</label>
              <input
                id="exp-description"
                type="text"
                className="input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Trader Joe's groceries"
              />
              {fieldErrors.description && (
                <span className="field-error">{fieldErrors.description}</span>
              )}
            </div>

            <div className="form-row">
              <div className="field">
                <label htmlFor="exp-date">Date</label>
                <input
                  id="exp-date"
                  type="date"
                  className="input"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
                {fieldErrors.date && <span className="field-error">{fieldErrors.date}</span>}
              </div>

              <div className="field">
                <label htmlFor="exp-payment">Payment Method</label>
                <select
                  id="exp-payment"
                  className="select"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  <option value="card">Card</option>
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : isEdit ? 'Update Expense' : 'Save Expense'}
              </button>
              <Link to="/expenses" className="btn btn-secondary">
                Cancel
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
