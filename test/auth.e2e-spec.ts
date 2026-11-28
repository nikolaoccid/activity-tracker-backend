import * as jwt from 'jsonwebtoken';

import { Api, bootApi, PASSWORD } from './support/api';

describe('authentication and authorization', () => {
  let api: Api;

  beforeAll(async () => {
    api = await bootApi();
  });
  afterAll(() => api.close());

  describe('POST /auth/login/jwt', () => {
    it('returns a token for valid credentials', async () => {
      const { body } = await api.http
        .post('/auth/login/jwt')
        .send({ email: 'admin@example.com', password: PASSWORD })
        .expect(201);

      expect(body).toEqual({ token: expect.any(String) });
    });

    it('answers 401 with the same body for a wrong password and an unknown email', async () => {
      const wrongPassword = await api.http
        .post('/auth/login/jwt')
        .send({ email: 'admin@example.com', password: 'wrong' })
        .expect(401);
      const unknownEmail = await api.http
        .post('/auth/login/jwt')
        .send({ email: 'nobody@example.com', password: 'wrong' })
        .expect(401);

      expect(wrongPassword.body).toEqual({
        code: 'invalid_credentials',
        message: 'Invalid username or password',
        requestId: expect.any(String),
      });
      expect({ ...unknownEmail.body, requestId: undefined }).toEqual({
        ...wrongPassword.body,
        requestId: undefined,
      });
    });

    it('answers 400 listing every invalid field', async () => {
      const { body } = await api.http.post('/auth/login/jwt').send({ email: 'nope' }).expect(400);

      expect(body).toEqual({
        code: 'validation_failed',
        message: 'Validation failed',
        details: expect.arrayContaining(['email must be an email', 'password should not be empty']),
        requestId: expect.any(String),
      });
    });

    it('rejects fields it does not know', async () => {
      const { body } = await api.http
        .post('/auth/login/jwt')
        .send({ email: 'admin@example.com', password: PASSWORD, role: 'admin' })
        .expect(400);

      expect(body.details).toContain('property role should not exist');
    });
  });

  describe('every route is authenticated by default', () => {
    it.each([
      '/users',
      '/users/me',
      '/category/all',
      '/school-year',
      '/Statistics/project-users/1',
      '/export/project-users',
    ])('GET %s answers 401 without a token', async (path) => {
      const { body } = await api.http.get(path).expect(401);

      expect(body).toEqual({
        code: 'unauthenticated',
        message: 'Authentication is required',
        requestId: expect.any(String),
      });
    });

    it('rejects a token signed with another secret', async () => {
      const forged = jwt.sign({ userId: 1 }, 'some-other-secret-value');

      await api.http.get('/users/me').set('Authorization', `Bearer ${forged}`).expect(401);
    });

    it('rejects an expired token', async () => {
      const expired = jwt.sign({ userId: 1 }, 'e2e-jwt-secret-at-least-16', { expiresIn: -10 });

      await api.http.get('/users/me').set('Authorization', `Bearer ${expired}`).expect(401);
    });

    it('rejects a valid token whose user no longer exists', async () => {
      const orphan = jwt.sign({ userId: 99999 }, 'e2e-jwt-secret-at-least-16');

      await api.http.get('/users/me').set('Authorization', `Bearer ${orphan}`).expect(401);
    });

    it('rejects a malformed Authorization header', async () => {
      await api.http.get('/users/me').set('Authorization', 'Token abc').expect(401);
    });
  });

  describe('roles', () => {
    it('lets a standard user read their own profile and nothing else', async () => {
      const standard = await api.signInAs('standard-user', 'standard@example.com');

      const me = await standard.get('/users/me').expect(200);
      expect(me.body).toMatchObject({ email: 'standard@example.com', role: 'standard-user' });

      const denied = await standard.get('/category/all').expect(403);
      expect(denied.body).toEqual({
        code: 'forbidden',
        message: 'You are not allowed to do this',
        requestId: expect.any(String),
      });
      await standard.get('/users').expect(403);
      await standard
        .post('/users')
        .send({ email: 'x@example.com', password: PASSWORD, name: 'X' })
        .expect(403);
    });

    it('lets an admin use admin routes', async () => {
      await api.admin.get('/category/all').expect(200);
      await api.admin.get('/users').expect(200);
    });
  });

  describe('users', () => {
    it('lets an admin create a standard user and never exposes the password hash', async () => {
      const { body } = await api.admin
        .post('/users')
        .send({ email: 'new@example.com', password: PASSWORD, name: 'New Person' })
        .expect(201);

      expect(body).toEqual({
        id: expect.any(Number),
        email: 'new@example.com',
        name: 'New Person',
        role: 'standard-user',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
      const [stored] = await api.sql(
        `SELECT password_hash FROM "user" WHERE email = 'new@example.com'`,
      );
      expect(stored.password_hash).toMatch(/^\$2[aby]\$/);
    });

    it('cannot be told which role to give: the role field is rejected', async () => {
      await api.admin
        .post('/users')
        .send({ email: 'sneaky@example.com', password: PASSWORD, name: 'Sneaky', role: 'admin' })
        .expect(400);
    });

    it('answers 409 for an email that is taken', async () => {
      const { body } = await api.admin
        .post('/users')
        .send({ email: 'admin@example.com', password: PASSWORD, name: 'Again' })
        .expect(409);

      expect(body.code).toBe('conflict');
    });

    it('rejects short passwords', async () => {
      const { body } = await api.admin
        .post('/users')
        .send({ email: 'short@example.com', password: 'short', name: 'Short' })
        .expect(400);

      expect(body.details).toEqual(['password must be longer than or equal to 8 characters']);
    });

    it('lists users in pages when asked', async () => {
      const first = await api.admin.get('/users?limit=1').expect(200);

      expect(first.body).toHaveLength(1);
      expect(first.headers['x-next-cursor']).toBe(String(first.body[0].id));
      const second = await api.admin
        .get(`/users?limit=1&cursor=${first.headers['x-next-cursor']}`)
        .expect(200);
      expect(second.body[0].id).toBeGreaterThan(first.body[0].id);
    });
  });
});
