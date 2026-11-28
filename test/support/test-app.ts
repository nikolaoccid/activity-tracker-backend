import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomBytes } from 'crypto';

import { createDatabase } from '../../scripts/embedded-pg';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';
import { monitorContract } from './contract';
import { testPg } from './pg-options';

export interface TestApp {
  app: INestApplication;
  baseUrl: string;
  databaseUrl: string;
  close: () => Promise<void>;
}

/** Boots the application against a fresh, empty database and listens on a random port. */
export async function createTestApp(): Promise<TestApp> {
  const database = `e2e_${randomBytes(6).toString('hex')}`;
  await createDatabase(testPg, database);

  Object.assign(process.env, {
    DATABASE_HOST: 'localhost',
    DATABASE_PORT: String(testPg.port),
    DATABASE_USERNAME: testPg.user,
    DATABASE_PASSWORD: testPg.password,
    DATABASE_NAME: database,
    DATABASE_DISABLE_SSL: 'true',
    JWT_SECRET: 'e2e-jwt-secret-at-least-16',
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    THROTTLE_LIMIT: '100000',
  });

  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication({ bufferLogs: true });
  configureApp(app);
  const contract = monitorContract(app);
  await app.listen(0);

  const baseUrl = await app.getUrl();
  return {
    app,
    baseUrl: baseUrl.replace('[::1]', 'localhost'),
    databaseUrl: `postgres://${testPg.user}:${testPg.password}@localhost:${testPg.port}/${database}`,
    close: async () => {
      await app.close();
      contract.assertClean();
    },
  };
}
