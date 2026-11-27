/* Fills the local database with fictional demo data.
 *   npm run seed            seed once (does nothing when already seeded)
 *   npm run seed -- --reset empty the application tables and seed again
 * Uses the DATABASE_* variables; without them it targets the embedded dev database (npm run db:up).
 * Refuses to run with NODE_ENV=production. The demo sign-in is demo@example.com / demo1234. */
import { DataSource } from 'typeorm';

import { AppConfig } from '../src/common/config/app-config';
import { buildDataSourceOptions } from '../src/common/database/data-source-options';
import { DEMO_EMAIL, DEMO_PASSWORD, seedDemoData } from './seed/seed-demo';

const localDatabase = {
  DATABASE_HOST: 'localhost',
  DATABASE_PORT: process.env.LOCAL_DB_PORT ?? '54320',
  DATABASE_NAME: process.env.LOCAL_DB_NAME ?? 'activity_tracker',
  DATABASE_USERNAME: process.env.LOCAL_DB_USER ?? 'activity',
  DATABASE_PASSWORD: process.env.LOCAL_DB_PASSWORD ?? 'activity',
  DATABASE_DISABLE_SSL: 'true',
  JWT_SECRET: 'not-used-by-the-seed-script',
};

async function main() {
  const usesOwnDatabase = Boolean(process.env.DATABASE_HOST);
  const config = new AppConfig({
    ...(usesOwnDatabase ? {} : localDatabase),
    ...process.env,
    DATABASE_RUN_MIGRATIONS: 'true',
  });
  const dataSource = new DataSource(buildDataSourceOptions(config));
  await dataSource.initialize();
  try {
    const wrote = await seedDemoData(dataSource, { reset: process.argv.includes('--reset') });
    console.log(
      wrote
        ? `Seeded demo data. Sign in with ${DEMO_EMAIL} / ${DEMO_PASSWORD}`
        : 'Already seeded, nothing to do (use --reset to start over).',
    );
  } finally {
    await dataSource.destroy();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
