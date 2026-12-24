import * as dotenv from 'dotenv';

import { environmentSchema } from './environment-schema';

export class ConfigError extends Error {
  constructor(problems: string[]) {
    super(`Invalid configuration:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
    this.name = 'ConfigError';
  }
}

/** Typed, validated configuration. The only place that reads environment variables. */
export class AppConfig {
  readonly environment: 'development' | 'test' | 'production';
  readonly port: number;
  readonly logLevel: string;
  readonly database: {
    host: string;
    port: number;
    name: string;
    username: string;
    password: string;
    ssl: boolean;
    poolSize: number;
    statementTimeoutMs: number;
    runMigrations: boolean;
  };
  readonly auth: { jwtSecret: string; jwtExpiresIn: string };
  readonly http: {
    corsOrigins: string[];
    trustProxy: boolean;
    throttleTtlSeconds: number;
    throttleLimit: number;
    shutdownDelayMs: number;
  };

  constructor(env: NodeJS.ProcessEnv) {
    const parsed = environmentSchema.safeParse(env);
    if (!parsed.success) {
      throw new ConfigError(parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`));
    }
    const values = parsed.data;
    this.environment = values.NODE_ENV;
    this.port = values.PORT;
    this.logLevel = values.LOG_LEVEL;
    this.database = {
      host: values.DATABASE_HOST,
      port: values.DATABASE_PORT,
      name: values.DATABASE_NAME,
      username: values.DATABASE_USERNAME,
      password: values.DATABASE_PASSWORD,
      ssl: !values.DATABASE_DISABLE_SSL,
      poolSize: values.DATABASE_POOL_SIZE,
      statementTimeoutMs: values.DATABASE_STATEMENT_TIMEOUT_MS,
      runMigrations: values.DATABASE_RUN_MIGRATIONS,
    };
    this.auth = {
      jwtSecret: values.JWT_SECRET,
      jwtExpiresIn: values.JWT_EXPIRES_IN,
    };
    this.http = {
      corsOrigins: values.CORS_ORIGINS.split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
      trustProxy: values.TRUST_PROXY,
      throttleTtlSeconds: values.THROTTLE_TTL_SECONDS,
      throttleLimit: values.THROTTLE_LIMIT,
      shutdownDelayMs: values.SHUTDOWN_DELAY_MS,
    };
  }

  get isProduction() {
    return this.environment === 'production';
  }
}

/** Reads `.env` and `envs/.env.<ENV_NAME>` (without overriding real environment variables), then validates. */
export function loadAppConfig(): AppConfig {
  dotenv.config({ path: '.env', quiet: true });
  dotenv.config({ path: `envs/.env.${process.env.ENV_NAME ?? 'local'}`, quiet: true });
  return new AppConfig(process.env);
}
