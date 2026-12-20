const request = require('supertest');
const app = require('../src/app');

async function setupUser(email = 'exp-user@example.com') {
  const reg = await request(app).post('/api/auth/register').send({
    name: 'Expense User',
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

describe('Expenses API', () => {
  describe('CRUD & Validation', () => {
    it('creates, reads, updates, and deletes an expense', async () => {
      const { token, categories } = await setupUser();

      const createRes = await request(app)
        .post('/api/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          amount: 45.75,
          category: categories.Food,
          description: 'Grocery shopping',
          date: '2026-12-15',
          paymentMethod: 'upi',
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.data.amount).toBe(45.75);
      expect(createRes.body.data.category.name).toBe('Food');

      const expenseId = createRes.body.data._id;

      const getRes = await request(app)
        .get(`/api/expenses/${expenseId}`)
        .set('Authorization', `Bearer ${token}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body.data.description).toBe('Grocery shopping');

      const updateRes = await request(app)
        .put(`/api/expenses/${expenseId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ amount: 52.0, description: 'Weekly groceries' });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.amount).toBe(52.0);
      expect(updateRes.body.data.description).toBe('Weekly groceries');

      const deleteRes = await request(app)
        .delete(`/api/expenses/${expenseId}`)
        .set('Authorization', `Bearer ${token}`);
      expect(deleteRes.status).toBe(200);

      const getAfterDelete = await request(app)
        .get(`/api/expenses/${expenseId}`)
        .set('Authorization', `Bearer ${token}`);
      expect(getAfterDelete.status).toBe(404);
    });

    it('rejects invalid expense payloads with 400', async () => {
      const { token, categories } = await setupUser();

      const res = await request(app)
        .post('/api/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          amount: -10,
          category: categories.Food,
          description: '',
          date: 'not-a-date',
          paymentMethod: 'crypto',
        });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe('Validation failed');
      expect(res.body.error.details.length).toBeGreaterThanOrEqual(3);
    });

    it('rejects boolean amounts, sub-cent amounts (< 0.01), and impossible calendar dates', async () => {
      const { token, categories } = await setupUser();

      const boolRes = await request(app)
        .post('/api/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          amount: true,
          category: categories.Food,
          description: 'Boolean amount',
          date: '2026-12-10',
          paymentMethod: 'card',
        });
      expect(boolRes.status).toBe(400);
      expect(boolRes.body.error.message).toBe('Validation failed');

      const tinyRes = await request(app)
        .post('/api/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          amount: 0.001,
          category: categories.Food,
          description: 'Sub-cent amount',
          date: '2026-12-10',
          paymentMethod: 'card',
        });
      expect(tinyRes.status).toBe(400);
      expect(tinyRes.body.error.message).toBe('Validation failed');

      const badDateRes = await request(app)
        .post('/api/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          amount: 10,
          category: categories.Food,
          description: 'Impossible date',
          date: '2026-02-30',
          paymentMethod: 'card',
        });
      expect(badDateRes.status).toBe(400);
      expect(badDateRes.body.error.message).toBe('Validation failed');

      const reversedRangeRes = await request(app)
        .get('/api/expenses?startDate=2026-12-31&endDate=2026-01-01')
        .set('Authorization', `Bearer ${token}`);
      expect(reversedRangeRes.status).toBe(400);
    });
  });

  describe('Ownership & Authorization', () => {
    it('prevents users from accessing, modifying, or using another user expenses/categories', async () => {
      const userA = await setupUser('alice-exp@example.com');
      const userB = await setupUser('bob-exp@example.com');

      const created = await request(app)
        .post('/api/expenses')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({
          amount: 100,
          category: userA.categories.Rent,
          description: 'Utilities',
          date: '2026-12-01',
          paymentMethod: 'card',
        });

      const expenseId = created.body.data._id;

      // User B cannot view, update, or delete User A's expense
      expect(
        (
          await request(app)
            .get(`/api/expenses/${expenseId}`)
            .set('Authorization', `Bearer ${userB.token}`)
        ).status
      ).toBe(404);

      expect(
        (
          await request(app)
            .put(`/api/expenses/${expenseId}`)
            .set('Authorization', `Bearer ${userB.token}`)
            .send({ amount: 999 })
        ).status
      ).toBe(404);

      expect(
        (
          await request(app)
            .delete(`/api/expenses/${expenseId}`)
            .set('Authorization', `Bearer ${userB.token}`)
        ).status
      ).toBe(404);

      // User B cannot create an expense referencing User A's category
      const crossCat = await request(app)
        .post('/api/expenses')
        .set('Authorization', `Bearer ${userB.token}`)
        .send({
          amount: 20,
          category: userA.categories.Food,
          description: 'Cross user category',
          date: '2026-12-02',
          paymentMethod: 'cash',
        });
      expect(crossCat.status).toBe(404);

      // User B cannot update their own expense to reference User A's category
      const ownB = await request(app)
        .post('/api/expenses')
        .set('Authorization', `Bearer ${userB.token}`)
        .send({
          amount: 20,
          category: userB.categories.Food,
          description: 'Own expense B',
          date: '2026-12-02',
          paymentMethod: 'cash',
        });
      const crossUpdate = await request(app)
        .put(`/api/expenses/${ownB.body.data._id}`)
        .set('Authorization', `Bearer ${userB.token}`)
        .send({ category: userA.categories.Food });
      expect(crossUpdate.status).toBe(404);
    });
  });

  describe('Filtering, Search, Sorting & Pagination', () => {
    it('filters by category, paymentMethod, date range, search, sorts, and paginates', async () => {
      const { token, categories } = await setupUser();

      const seedItems = [
        {
          amount: 15,
          category: categories.Food,
          description: 'Coffee shop',
          date: '2026-12-01',
          paymentMethod: 'cash',
        },
        {
          amount: 60,
          category: categories.Food,
          description: 'Dinner at Bistro',
          date: '2026-12-05',
          paymentMethod: 'card',
        },
        {
          amount: 30,
          category: categories.Transport,
          description: 'Metro card topup',
          date: '2026-12-10',
          paymentMethod: 'upi',
        },
        {
          amount: 120,
          category: categories.Entertainment,
          description: 'Concert tickets',
          date: '2026-12-15',
          paymentMethod: 'card',
        },
        {
          amount: 40,
          category: categories.Food,
          description: 'Coffee beans bag',
          date: '2026-12-20',
          paymentMethod: 'upi',
        },
      ];

      for (const item of seedItems) {
        await request(app).post('/api/expenses').set('Authorization', `Bearer ${token}`).send(item);
      }

      // Filter by category + search
      const foodCoffee = await request(app)
        .get(`/api/expenses?category=${categories.Food}&search=coffee`)
        .set('Authorization', `Bearer ${token}`);
      expect(foodCoffee.status).toBe(200);
      expect(foodCoffee.body.total).toBe(2);
      expect(foodCoffee.body.data.map((e) => e.description)).toEqual([
        'Coffee beans bag',
        'Coffee shop',
      ]);

      // Filter by paymentMethod and date range
      const cardRange = await request(app)
        .get('/api/expenses?paymentMethod=card&startDate=2026-12-04&endDate=2026-12-16')
        .set('Authorization', `Bearer ${token}`);
      expect(cardRange.status).toBe(200);
      expect(cardRange.body.total).toBe(2);

      // Sort by amount asc + pagination
      const page2 = await request(app)
        .get('/api/expenses?sortBy=amount&sortOrder=asc&page=2&limit=2')
        .set('Authorization', `Bearer ${token}`);
      expect(page2.status).toBe(200);
      expect(page2.body).toMatchObject({
        page: 2,
        limit: 2,
        total: 5,
        totalPages: 3,
      });
      expect(page2.body.data.map((e) => e.amount)).toEqual([40, 60]);
    });
  });
});
