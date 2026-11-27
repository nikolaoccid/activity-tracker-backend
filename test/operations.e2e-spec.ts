import { LifecycleState } from '../src/common/health/lifecycle-state';
import { Api, bootApi, PASSWORD } from './support/api';

describe('operations: health, headers, limits', () => {
  let api: Api;

  beforeAll(async () => {
    api = await bootApi();
  });
  afterAll(() => api.close());

  describe('health', () => {
    it('answers liveness without authentication', async () => {
      const { body } = await api.http.get('/health/live').expect(200);

      expect(body).toEqual({ status: 'ok' });
    });

    it('answers readiness with the database check', async () => {
      const { body } = await api.http.get('/health/ready').expect(200);

      expect(body).toMatchObject({
        status: 'ok',
        info: { database: { status: 'up' }, lifecycle: { status: 'up' } },
      });
    });

    it('stops being ready as soon as shutdown starts, while liveness stays up', async () => {
      const lifecycle = api.app.get(LifecycleState);

      await lifecycle.onModuleDestroy();

      const { body } = await api.http.get('/health/ready').expect(503);
      expect(body.code).toBe('service_unavailable');
      await api.http.get('/health/live').expect(200);
    });
  });

  describe('request id', () => {
    it('generates one, returns it in the header and in error bodies', async () => {
      const response = await api.http.get('/users/me').expect(401);

      expect(response.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
      expect(response.body.requestId).toBe(response.headers['x-request-id']);
    });

    it('keeps the one the caller sent', async () => {
      const response = await api.http
        .get('/users/me')
        .set('X-Request-Id', 'trace-abc-123')
        .expect(401);

      expect(response.headers['x-request-id']).toBe('trace-abc-123');
      expect(response.body.requestId).toBe('trace-abc-123');
    });
  });

  describe('browser-facing headers', () => {
    it('sets security headers with helmet', async () => {
      const response = await api.http.get('/health/live');

      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['x-powered-by']).toBeUndefined();
      expect(response.headers['strict-transport-security']).toBeDefined();
    });

    it('allows only the configured origins', async () => {
      const allowed = await api.http.get('/health/live').set('Origin', 'http://localhost:5173');
      const stranger = await api.http.get('/health/live').set('Origin', 'https://evil.example.com');

      expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');
      expect(allowed.headers['access-control-allow-credentials']).toBe('true');
      expect(stranger.headers['access-control-allow-origin']).toBeUndefined();
    });

    it('answers pre-flight requests for the allowed origin', async () => {
      const response = await api.http
        .options('/category')
        .set('Origin', 'http://localhost:5173')
        .set('Access-Control-Request-Method', 'POST')
        .expect(204);

      expect(response.headers['access-control-allow-methods']).toContain('POST');
    });
  });

  describe('error bodies', () => {
    it('answers 404 for unknown routes in the common shape', async () => {
      const { body } = await api.admin.get('/does-not-exist').expect(404);

      expect(body).toEqual({
        code: 'not_found',
        message: 'Cannot GET /does-not-exist',
        requestId: expect.any(String),
      });
    });

    it('answers 400 for a body that is not JSON', async () => {
      const { body } = await api.admin
        .post('/category')
        .set('Content-Type', 'application/json')
        .send('{not json')
        .expect(400);

      expect(body.code).toBe('bad_request');
    });

    it('answers 413 for a body above the size limit', async () => {
      const { body } = await api.admin
        .post('/category')
        .send({ categoryName: 'x'.repeat(2_000_000) })
        .expect(413);

      expect(body.code).toBe('payload_too_large');
    });

    it('does not leak internals on unexpected failures', async () => {
      await api.sql(`ALTER TABLE category RENAME TO category_hidden`);
      try {
        const { body } = await api.admin.get('/category/all').expect(500);

        expect(body).toEqual({
          code: 'internal_error',
          message: 'Internal server error',
          requestId: expect.any(String),
        });
      } finally {
        await api.sql(`ALTER TABLE category_hidden RENAME TO category`);
      }
    });
  });

  describe('rate limiting', () => {
    it('limits login attempts per client with 429', async () => {
      const attempt = () =>
        api.http.post('/auth/login/jwt').send({ email: 'admin@example.com', password: PASSWORD });
      const statuses: number[] = [];
      for (let i = 0; i < 12; i++) statuses.push((await attempt()).status);

      // The limit is 10 a minute; signing the admin in during setup already used one.
      expect(statuses.filter((status) => status === 201)).toHaveLength(9);
      expect(statuses.slice(9)).toEqual([429, 429, 429]);
      const { body } = await attempt();
      expect(body).toEqual({
        code: 'too_many_requests',
        message: expect.any(String),
        requestId: expect.any(String),
      });
    });
  });
});
