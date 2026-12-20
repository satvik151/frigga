const request = require('supertest');
const app = require('../src/app');
const { Category, DEFAULT_CATEGORIES } = require('../src/models/Category');

describe('Auth API', () => {
  const sampleUser = {
    name: 'Alice Johnson',
    email: 'alice@example.com',
    password: 'password123',
  };

  describe('POST /api/auth/register', () => {
    it('registers a user, hashes password, seeds default categories, and returns JWT', async () => {
      const res = await request(app).post('/api/auth/register').send(sampleUser);

      expect(res.status).toBe(201);
      expect(res.body.token).toBeTruthy();
      expect(res.body.user).toEqual({
        id: expect.any(String),
        name: 'Alice Johnson',
        email: 'alice@example.com',
      });
      expect(res.body.user.password).toBeUndefined();

      const categories = await Category.find({ user: res.body.user.id });
      expect(categories).toHaveLength(DEFAULT_CATEGORIES.length);
      expect(categories.map((c) => c.name).sort()).toEqual([...DEFAULT_CATEGORIES].sort());
    });

    it('rejects duplicate email with 409', async () => {
      await request(app).post('/api/auth/register').send(sampleUser);
      const res = await request(app).post('/api/auth/register').send(sampleUser);

      expect(res.status).toBe(409);
      expect(res.body.error.message).toMatch(/already registered/i);
    });

    it('returns 400 validation error for invalid input', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'A', email: 'not-an-email', password: '123' });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe('Validation failed');
      expect(res.body.error.details.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send(sampleUser);
    });

    it('logs in with valid credentials and returns JWT', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: sampleUser.email,
        password: sampleUser.password,
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTruthy();
      expect(res.body.user.email).toBe(sampleUser.email);
    });

    it('rejects wrong password with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: sampleUser.email,
        password: 'wrong-password',
      });

      expect(res.status).toBe(401);
      expect(res.body.error.message).toMatch(/invalid/i);
    });

    it('rejects unknown email with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: sampleUser.password,
      });

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns current user when authenticated', async () => {
      const reg = await request(app).post('/api/auth/register').send(sampleUser);
      const token = reg.body.token;

      const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toEqual({
        id: reg.body.user.id,
        name: sampleUser.name,
        email: sampleUser.email,
      });
    });

    it('rejects missing or invalid token with 401', async () => {
      const resNoAuth = await request(app).get('/api/auth/me');
      expect(resNoAuth.status).toBe(401);

      const resBadAuth = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(resBadAuth.status).toBe(401);
    });
  });

  describe('Health & 404', () => {
    it('returns 200 on /api/health', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: 'ok' });
    });

    it('returns 404 in standard error format for unknown routes', async () => {
      const res = await request(app).get('/api/nonexistent');
      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        error: {
          message: expect.stringMatching(/not found/i),
          details: null,
        },
      });
    });
  });
});
