import { join } from 'path';
import { DataSourceOptions } from 'typeorm';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';

import { AppConfig } from '../config/app-config';

const sourceRoot = join(__dirname, '..', '..');
/** Running from TypeScript (jest, ts-node) or from the compiled output. */
const extension = __filename.endsWith('.ts') ? 'ts' : 'js';

/** Shared by the application and the TypeORM CLI. The schema only changes through migrations. */
export function buildDataSourceOptions(config: AppConfig): DataSourceOptions {
  const { database } = config;
  return {
    type: 'postgres',
    host: database.host,
    port: database.port,
    username: database.username,
    password: database.password,
    database: database.name,
    ssl: database.ssl,
    entities: [join(sourceRoot, '**', `*.entity.${extension}`)],
    migrations: [join(sourceRoot, 'migrations', `*.${extension}`)],
    migrationsTableName: 'migrations',
    migrationsRun: database.runMigrations,
    synchronize: false,
    logging: false,
    namingStrategy: new SnakeNamingStrategy(),
    applicationName: 'activity-tracker',
    extra: {
      max: database.poolSize,
      statement_timeout: database.statementTimeoutMs,
    },
  };
}
