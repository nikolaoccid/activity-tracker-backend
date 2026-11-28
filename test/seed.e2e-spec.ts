import request from 'supertest';
import { DataSource } from 'typeorm';

import { generateDemoData } from '../scripts/seed/demo-data';
import {
  DEMO_EMAIL,
  DEMO_PASSWORD,
  seedDemoData,
  SeedRefusedError,
} from '../scripts/seed/seed-demo';
import { bootApi } from './support/api';
import { createEmptyDatabase, openDataSource } from './support/databases';

describe('demo seed', () => {
  let dataSource: DataSource;

  beforeEach(async () => {
    dataSource = await openDataSource(await createEmptyDatabase('seed'));
    await dataSource.runMigrations();
  });
  afterEach(() => dataSource.destroy());

  const counts = async () => {
    const [row] = await dataSource.query(`
      SELECT (SELECT count(*) FROM "user")::int AS users, (SELECT count(*) FROM project_user)::int AS children,
             (SELECT count(*) FROM activity)::int AS activities, (SELECT count(*) FROM student_on_activity)::int AS attendances,
             (SELECT count(*) FROM user_request)::int AS requests`);
    return row;
  };

  it('fills an empty database with an admin and a realistic amount of data', async () => {
    expect(await seedDemoData(dataSource, { environment: 'development' })).toBe(true);

    const data = generateDemoData();
    expect(await counts()).toEqual({
      users: 1,
      children: data.children.length,
      activities: data.activities.length,
      attendances: data.attendances.length,
      requests: data.requests.length,
    });
    const [admin] = await dataSource.query(`SELECT email, role FROM "user"`);
    expect(admin).toEqual({ email: DEMO_EMAIL, role: 'admin' });
  });

  it('is idempotent: a second run changes nothing', async () => {
    await seedDemoData(dataSource, { environment: 'development' });
    const before = await counts();

    expect(await seedDemoData(dataSource, { environment: 'development' })).toBe(false);

    expect(await counts()).toEqual(before);
  });

  it('starts over on request and leaves the id sequences usable', async () => {
    await seedDemoData(dataSource, { environment: 'development' });
    await dataSource.query(`DELETE FROM user_request`);

    expect(await seedDemoData(dataSource, { environment: 'development', reset: true })).toBe(true);

    expect((await counts()).requests).toBe(generateDemoData().requests.length);
    await dataSource.query(`INSERT INTO category (category_name) VALUES ('Brand new')`);
  });

  it('refuses to run in production', async () => {
    await expect(seedDemoData(dataSource, { environment: 'production' })).rejects.toBeInstanceOf(
      SeedRefusedError,
    );

    expect((await counts()).users).toBe(0);
  });

  it('only contains fictional data', () => {
    const { children, associates } = generateDemoData();

    expect(children.every((child) => String(child.oib).startsWith('0000'))).toBe(true);
    expect(children.every((child) => String(child.email).endsWith('@example.com'))).toBe(true);
    expect(associates.every((associate) => String(associate.email).endsWith('@example.com'))).toBe(
      true,
    );
  });

  it('produces the same data every time', () => {
    expect(generateDemoData()).toEqual(generateDemoData());
    expect(generateDemoData(1)).not.toEqual(generateDemoData(2));
  });

  it('creates the documented demo account, which signs in and sees seeded data through the API', async () => {
    const api = await bootApi();
    const apiDataSource = await openDataSource(new URL(api.databaseUrl).pathname.slice(1));
    try {
      await seedDemoData(apiDataSource, { environment: 'development' });

      const { body } = await api.http
        .post('/auth/login/jwt')
        .send({ email: DEMO_EMAIL, password: DEMO_PASSWORD })
        .expect(201);
      const statistics = await request(api.app.getHttpServer())
        .get('/Statistics/project-users/1')
        .set('Authorization', `Bearer ${body.token}`)
        .expect(200);

      expect(statistics.body.totalUsers).toBeGreaterThan(30);
    } finally {
      await apiDataSource.destroy();
      await api.close();
    }
  });
});
