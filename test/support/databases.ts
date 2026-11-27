import { randomBytes } from 'crypto';
import { DataSource } from 'typeorm';

import { createDatabase } from '../../scripts/embedded-pg';
import { AppConfig } from '../../src/common/config/app-config';
import { buildDataSourceOptions } from '../../src/common/database/data-source-options';
import { testPg } from './pg-options';

export async function createEmptyDatabase(prefix = 'db'): Promise<string> {
  const name = `${prefix}_${randomBytes(6).toString('hex')}`;
  await createDatabase(testPg, name);
  return name;
}

export function configFor(database: string, overrides: Record<string, string> = {}): AppConfig {
  return new AppConfig({
    DATABASE_HOST: 'localhost',
    DATABASE_PORT: String(testPg.port),
    DATABASE_USERNAME: testPg.user,
    DATABASE_PASSWORD: testPg.password,
    DATABASE_NAME: database,
    DATABASE_DISABLE_SSL: 'true',
    DATABASE_RUN_MIGRATIONS: 'false',
    JWT_SECRET: 'e2e-jwt-secret-at-least-16',
    ...overrides,
  });
}

/** A data source on the production entities and migrations; the caller decides when to run them. */
export async function openDataSource(database: string): Promise<DataSource> {
  const dataSource = new DataSource(buildDataSourceOptions(configFor(database)));
  await dataSource.initialize();
  return dataSource;
}
