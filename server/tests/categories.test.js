const request = require('supertest');
const app = require('../src/app');

async function registerAndGetAuth(email = 'cat-user@example.com') {
  const res = await request(app).post('/api/auth/register').send({
    name: 'Category User',
    email,
    password: 'password123',
  });
  return res.body;
}

describe('Categories API', () => {
  it('lists seeded default categories for the authenticated user', async () => {
    const { token } = await registerAndGetAuth();

    const res = await request(app).get('/api/categories').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(6);
    expect(res.body.data.map((c) => c.name)).toEqual(
      expect.arrayContaining(['Food', 'Transport', 'Rent', 'Entertainment', 'Health', 'Other'])
    );
  });

  it('creates a custom category and rejects duplicates (case-insensitive)', async () => {
    const { token } = await registerAndGetAuth();

    const createRes = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Subscriptions' });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.name).toBe('Subscriptions');
    expect(createRes.body.data.isDefault).toBe(false);

    const dupRes = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'subscriptions' });

    expect(dupRes.status).toBe(409);
  });

  it('deletes an unused category and blocks deleting another user category', async () => {
    const userA = await registerAndGetAuth('usera@example.com');
    const userB = await registerAndGetAuth('userb@example.com');

    const created = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ name: 'Travel' });

    const catId = created.body.data._id;

    const forbiddenDelete = await request(app)
      .delete(`/api/categories/${catId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    expect(forbiddenDelete.status).toBe(404);

    const delRes = await request(app)
      .delete(`/api/categories/${catId}`)
      .set('Authorization', `Bearer ${userA.token}`);
    expect(delRes.status).toBe(200);
  });

  it('prevents deleting a category that is referenced by an expense', async () => {
    const { token } = await registerAndGetAuth();
    const cats = await request(app).get('/api/categories').set('Authorization', `Bearer ${token}`);
    const foodId = cats.body.data.find((c) => c.name === 'Food')._id;

    await request(app).post('/api/expenses').set('Authorization', `Bearer ${token}`).send({
      amount: 12.5,
      category: foodId,
      description: 'Lunch',
      date: '2026-12-10',
      paymentMethod: 'card',
    });

    const delRes = await request(app)
      .delete(`/api/categories/${foodId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(delRes.status).toBe(409);
    expect(delRes.body.error.message).toMatch(/existing expenses/i);
  });

  it('prevents deleting a category that is referenced by a budget', async () => {
    const { token } = await registerAndGetAuth('budget-guard@example.com');
    const cats = await request(app).get('/api/categories').set('Authorization', `Bearer ${token}`);
    const transportId = cats.body.data.find((c) => c.name === 'Transport')._id;

    await request(app)
      .put('/api/budgets')
      .set('Authorization', `Bearer ${token}`)
      .send({ category: transportId, month: '2026-12', limit: 150 });

    const delRes = await request(app)
      .delete(`/api/categories/${transportId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(delRes.status).toBe(409);
    expect(delRes.body.error.message).toMatch(/existing budgets/i);
  });
});
