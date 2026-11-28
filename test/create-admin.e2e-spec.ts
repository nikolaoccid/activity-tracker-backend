import { DataSource } from 'typeorm';

import { upsertAdmin } from '../scripts/create-admin';
import { HashService } from '../src/common/security/hash.service';
import { createEmptyDatabase, openDataSource } from './support/databases';

describe('create-admin', () => {
  let dataSource: DataSource;

  beforeEach(async () => {
    dataSource = await openDataSource(await createEmptyDatabase('create_admin'));
    await dataSource.runMigrations();
  });
  afterEach(() => dataSource.destroy());

  const role = async (email: string) =>
    (await dataSource.query(`SELECT role FROM "user" WHERE email = $1`, [email]))[0]?.role;

  it('creates the first admin', async () => {
    expect(
      await upsertAdmin(dataSource, { email: 'first@example.com', name: 'First', password: 'long-enough-1' }),
    ).toBe('created');
    expect(await role('first@example.com')).toBe('admin');
    const [{ password_hash: passwordHash }] = await dataSource.query(`SELECT password_hash FROM "user"`);
    expect(await new HashService().isMatch('long-enough-1', passwordHash)).toBe(true);
  });

  it('promotes an existing account and is safe to repeat', async () => {
    await dataSource.query(`INSERT INTO "user"(email, password_hash, name) VALUES ('user@example.com', 'x', 'User')`);
    expect(await upsertAdmin(dataSource, { email: 'user@example.com', name: 'User', password: 'long-enough-1' })).toBe(
      'promoted',
    );
    expect(await upsertAdmin(dataSource, { email: 'user@example.com', name: 'User', password: 'long-enough-1' })).toBe(
      'promoted',
    );
    expect(await role('user@example.com')).toBe('admin');
  });

  it('rejects a short password', async () => {
    await expect(upsertAdmin(dataSource, { email: 'a@example.com', name: 'A', password: 'short' })).rejects.toThrow(
      'at least 8',
    );
  });
});
