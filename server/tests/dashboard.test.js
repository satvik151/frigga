const request = require('supertest');
const app = require('../src/app');

async function setupUser(email = 'dash-user@example.com') {
  const reg = await request(app).post('/api/auth/register').send({
    name: 'Dashboard User',
    email,
    password: 'password123',
  });
  const token = reg.body.token;
  const catsRes = await request(app).get('/api/categories').set('Authorization', `Bearer ${token}`);
  const categories = {};
  for (const cat of catsRes.body.data) {
    categories[cat.name] = cat._id;
  }
  return { token, categories };
}

describe('Dashboard API', () => {
  it('returns monthly aggregation: totalSpent, spendByCategory, dailyTrend, topExpenses, and budgetStatus', async () => {
    const { token, categories } = await setupUser();

    await request(app)
      .put('/api/budgets')
      .set('Authorization', `Bearer ${token}`)
      .send({ category: categories.Food, month: '2026-12', limit: 100 });

    const expenses = [
      {
        amount: 50,
        category: categories.Food,
        description: 'Dinner',
        date: '2026-12-02',
        paymentMethod: 'card',
      },
      {
        amount: 25,
        category: categories.Food,
        description: 'Lunch',
        date: '2026-12-02',
        paymentMethod: 'upi',
      },
      {
        amount: 400,
        category: categories.Rent,
        description: 'Monthly Rent',
        date: '2026-12-01',
        paymentMethod: 'upi',
      },
      {
        amount: 30,
        category: categories.Transport,
        description: 'Bus pass',
        date: '2026-12-05',
        paymentMethod: 'cash',
      },
      {
        amount: 15,
        category: categories.Health,
        description: 'Vitamins',
        date: '2026-12-06',
        paymentMethod: 'card',
      },
      {
        amount: 10,
        category: categories.Other,
        description: 'Pens',
        date: '2026-12-07',
        paymentMethod: 'cash',
      },
      // Different month should be excluded
      {
        amount: 900,
        category: categories.Rent,
        description: 'Nov Rent',
        date: '2026-11-01',
        paymentMethod: 'upi',
      },
    ];

    for (const exp of expenses) {
      await request(app).post('/api/expenses').set('Authorization', `Bearer ${token}`).send(exp);
    }

    const res = await request(app)
      .get('/api/dashboard?month=2026-12')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.month).toBe('2026-12');
    expect(res.body.totalSpent).toBe(530);
    expect(res.body.expenseCount).toBe(6);

    // spendByCategory sorted desc
    expect(res.body.spendByCategory[0]).toMatchObject({
      categoryName: 'Rent',
      total: 400,
      count: 1,
    });
    expect(res.body.spendByCategory[1]).toMatchObject({
      categoryName: 'Food',
      total: 75,
      count: 2,
    });

    // dailyTrend sorted asc
    expect(res.body.dailyTrend).toEqual([
      { date: '2026-12-01', total: 400 },
      { date: '2026-12-02', total: 75 },
      { date: '2026-12-05', total: 30 },
      { date: '2026-12-06', total: 15 },
      { date: '2026-12-07', total: 10 },
    ]);

    // topExpenses capped at 5 sorted by amount desc
    expect(res.body.topExpenses).toHaveLength(5);
    expect(res.body.topExpenses.map((e) => e.amount)).toEqual([400, 50, 30, 25, 15]);

    // budgetStatus included
    expect(res.body.budgetStatus).toHaveLength(1);
    expect(res.body.budgetStatus[0]).toMatchObject({
      spent: 75,
      limit: 100,
      percentUsed: 75,
      isWarning: false,
      isOverBudget: false,
    });
  });

  it('returns empty zeros for a month with no data', async () => {
    const { token } = await setupUser('empty-dash@example.com');

    const res = await request(app)
      .get('/api/dashboard?month=2026-01')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      month: '2026-01',
      totalSpent: 0,
      expenseCount: 0,
      spendByCategory: [],
      dailyTrend: [],
      topExpenses: [],
      budgetStatus: [],
    });
  });
});
