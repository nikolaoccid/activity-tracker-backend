import { hash } from 'bcrypt';
import { Client } from 'pg';
import request, { SuperTest, Test } from 'supertest';

import { createTestApp, TestApp } from './test-app';

export const PASSWORD = 'correct horse battery';

export interface Api extends TestApp {
  /** Unauthenticated requests. */
  http: SuperTest<Test>;
  /** Requests signed in as an admin. */
  admin: Authed;
  /** Creates a user straight in the database and signs in as them. */
  signInAs: (role: 'admin' | 'standard-user', email?: string) => Promise<Authed>;
  sql: <T = Record<string, unknown>>(text: string, values?: unknown[]) => Promise<T[]>;
}

export interface Authed {
  token: string;
  get: (path: string) => Test;
  post: (path: string) => Test;
  put: (path: string) => Test;
  patch: (path: string) => Test;
  delete: (path: string) => Test;
}

export async function bootApi(): Promise<Api> {
  const testApp = await createTestApp();
  const http = request(testApp.app.getHttpServer());

  const sql: Api['sql'] = async (text, values) => {
    const client = new Client({ connectionString: testApp.databaseUrl });
    await client.connect();
    try {
      return (await client.query(text, values)).rows;
    } finally {
      await client.end();
    }
  };

  const signInAs: Api['signInAs'] = async (role, email = `${role}-${Date.now()}@example.com`) => {
    await sql(`INSERT INTO "user" (email, password_hash, name, role) VALUES ($1, $2, $3, $4)`, [
      email,
      await hash(PASSWORD, 4),
      'Test User',
      role,
    ]);
    const { body } = await http
      .post('/auth/login/jwt')
      .send({ email, password: PASSWORD })
      .expect(201);
    const bearer = (test: Test) => test.set('Authorization', `Bearer ${body.token}`);
    return {
      token: body.token,
      get: (path) => bearer(http.get(path)),
      post: (path) => bearer(http.post(path)),
      put: (path) => bearer(http.put(path)),
      patch: (path) => bearer(http.patch(path)),
      delete: (path) => bearer(http.delete(path)),
    };
  };

  const admin = await signInAs('admin', 'admin@example.com');
  return { ...testApp, http, admin, signInAs, sql };
}
