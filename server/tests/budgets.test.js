const request = require('supertest');
const app = require('../src/app');

async function setupUser(email = 'budget-user@example.com') {
  const reg = await request(app).post('/api/auth/register').send({
    name: 'Budget User',
    email,
    password: 'password123',
  });
  const token = reg.body.token;
  const catsRes = await request(app).get('/api/categories').set('Authorization', `Bearer ${token}`);
  const categories = {};
  for (const cat of catsRes.body.data) {
    categories[cat.name] = cat._id;
  }
  return { token, user: reg.body.user, categories };
}

describe('Budgets API', () => {
  it('upserts a budget (create and update) and lists budgets for a month', async () => {
    const { token, categories } = await setupUser();

    const first = await request(app)
      .put('/api/budgets')
      .set('Authorization', `Bearer ${token}`)
      .send({ category: categories.Food, month: '2026-12', limit: 300 });

    expect(first.status).toBe(200);
    expect(first.body.data.limit).toBe(300);
    expect(first.body.data.category.name).toBe('Food');

    const second = await request(app)
      .put('/api/budgets')
      .set('Authorization', `Bearer ${token}`)
      .send({ category: categories.Food, month: '2026-12', limit: 450 });

    expect(second.status).toBe(200);
    expect(second.body.data._id).toBe(first.body.data._id);
    expect(second.body.data.limit).toBe(450);

    const listRes = await request(app)
      .get('/api/budgets?month=2026-12')
      .set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.month).toBe('2026-12');
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.data[0].limit).toBe(450);
  });

  it('computes budget status with 80% warning and 100% over-budget flags and omits unbudgeted categories', async () => {
    const { token, categories } = await setupUser();

    // Food: limit 100, spend 80 -> 80% (not > 80, so isWarning: false)
    // Transport: limit 100, spend 85 -> 85% (isWarning: true, isOverBudget: false)
    // Entertainment: limit 100, spend 120 -> 120% (isWarning: true, isOverBudget: true)
    // Health: limit 200, spend 0 -> 0%
    // Rent: NO budget, spend 500 -> omitted from budget status
    await request(app)
      .put('/api/budgets')
      .set('Authorization', `Bearer ${token}`)
      .send({ category: categories.Food, month: '2026-12', limit: 100 });
    await request(app)
      .put('/api/budgets')
      .set('Authorization', `Bearer ${token}`)
      .send({ category: categories.Transport, month: '2026-12', limit: 100 });
    await request(app)
      .put('/api/budgets')
      .set('Authorization', `Bearer ${token}`)
      .send({ category: categories.Entertainment, month: '2026-12', limit: 100 });
    await request(app)
      .put('/api/budgets')
      .set('Authorization', `Bearer ${token}`)
      .send({ category: categories.Health, month: '2026-12', limit: 200 });

    const expenses = [
      { amount: 80, category: categories.Food, description: 'Groceries', date: '2026-12-01' },
      { amount: 85, category: categories.Transport, description: 'Uber', date: '2026-12-15' },
      {
        amount: 120,
        category: categories.Entertainment,
        description: 'Show',
        date: '2026-12-31T23:00:00Z',
      },
      { amount: 500, category: categories.Rent, description: 'Room', date: '2026-12-05' },
      // Previous month expense should not count toward 2026-12
      {
        amount: 999,
        category: categories.Food,
        description: 'Nov food',
        date: '2026-11-30T23:59:59Z',
      },
    ];

    for (const exp of expenses) {
      await request(app)
        .post('/api/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({ ...exp, paymentMethod: 'card' });
    }

    const statusRes = await request(app)
      .get('/api/budgets/status?month=2026-12')
      .set('Authorization', `Bearer ${token}`);

    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data).toHaveLength(4);

    const byName = Object.fromEntries(statusRes.body.data.map((b) => [b.category.name, b]));
    expect(byName.Rent).toBeUndefined();
    expect(byName.Food).toMatchObject({
      spent: 80,
      limit: 100,
      remaining: 20,
      percentUsed: 80,
      isWarning: false,
      isOverBudget: false,
    });
    expect(byName.Transport).toMatchObject({
      spent: 85,
      limit: 100,
      remaining: 15,
      percentUsed: 85,
      isWarning: true,
      isOverBudget: false,
    });
    expect(byName.Entertainment).toMatchObject({
      spent: 120,
      limit: 100,
      remaining: -20,
      percentUsed: 120,
      isWarning: true,
      isOverBudget: true,
    });
    expect(byName.Health).toMatchObject({
      spent: 0,
      limit: 200,
      remaining: 200,
      percentUsed: 0,
      isWarning: false,
      isOverBudget: false,
    });
  });

  it('enforces validation, user isolation, and deletion', async () => {
    const userA = await setupUser('budget-a@example.com');
    const userB = await setupUser('budget-b@example.com');

    const badMonth = await request(app)
      .get('/api/budgets?month=2026-13')
      .set('Authorization', `Bearer ${userA.token}`);
    expect(badMonth.status).toBe(400);

    const crossCat = await request(app)
      .put('/api/budgets')
      .set('Authorization', `Bearer ${userB.token}`)
      .send({ category: userA.categories.Food, month: '2026-12', limit: 200 });
    expect(crossCat.status).toBe(404);

    const created = await request(app)
      .put('/api/budgets')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ category: userA.categories.Food, month: '2026-12', limit: 200 });

    const budgetId = created.body.data._id;

    const delByOther = await request(app)
      .delete(`/api/budgets/${budgetId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    expect(delByOther.status).toBe(404);

    const delOwn = await request(app)
      .delete(`/api/budgets/${budgetId}`)
      .set('Authorization', `Bearer ${userA.token}`);
    expect(delOwn.status).toBe(200);
    expect(delOwn.body).toEqual({ id: budgetId });
  });

  it('enforces strict numeric limits on budget upsert and preserves existing limit on invalid update', async () => {
    const { token, categories } = await setupUser('budget-strict@example.com');

    // Valid string & minimum 0.01
    const strRes = await request(app)
      .put('/api/budgets')
      .set('Authorization', `Bearer ${token}`)
      .send({ category: categories.Food, month: '2026-12', limit: '25.50' });
    expect(strRes.status).toBe(200);
    expect(strRes.body.data.limit).toBe(25.5);

    const minRes = await request(app)
      .put('/api/budgets')
      .set('Authorization', `Bearer ${token}`)
      .send({ category: categories.Transport, month: '2026-12', limit: 0.01 });
    expect(minRes.status).toBe(200);
    expect(minRes.body.data.limit).toBe(0.01);

    // Invalid limits: true, null, "", 0, 0.001
    for (const invalidLimit of [true, null, '', 0, 0.001]) {
      const badRes = await request(app)
        .put('/api/budgets')
        .set('Authorization', `Bearer ${token}`)
        .send({ category: categories.Food, month: '2026-12', limit: invalidLimit });
      expect(badRes.status).toBe(400);
      expect(badRes.body.error.message).toBe('Validation failed');
    }

    // Original limit remains unchanged after invalid update
    const listRes = await request(app)
      .get('/api/budgets?month=2026-12')
      .set('Authorization', `Bearer ${token}`);
    const foodBudget = listRes.body.data.find((b) => b.category.name === 'Food');
    expect(foodBudget.limit).toBe(25.5);
  });
});
