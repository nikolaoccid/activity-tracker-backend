import * as dotenv from 'dotenv';
import { z } from 'zod';

const flag = z.enum(['true', 'false']).transform((value) => value === 'true');

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  DATABASE_HOST: z.string().min(1),
  DATABASE_PORT: z.coerce.number().int().min(1).max(65535).default(5432),
  DATABASE_NAME: z.string().min(1),
  DATABASE_USERNAME: z.string().min(1),
  DATABASE_PASSWORD: z.string().min(1),
  DATABASE_DISABLE_SSL: flag.default('false'),
  DATABASE_POOL_SIZE: z.coerce.number().int().min(1).max(100).default(10),
  DATABASE_STATEMENT_TIMEOUT_MS: z.coerce.number().int().min(100).default(30000),
  DATABASE_RUN_MIGRATIONS: flag.default('true'),

  JWT_SECRET: z.string().min(16, 'must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().min(2).default('30d'),

  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  TRUST_PROXY: flag.default('false'),
  THROTTLE_TTL_SECONDS: z.coerce.number().int().min(1).default(60),
  THROTTLE_LIMIT: z.coerce.number().int().min(1).default(300),
  SHUTDOWN_DELAY_MS: z.coerce.number().int().min(0).default(0),
});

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
      throw new ConfigError(
        parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
      );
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
  dotenv.config({ path: '.env' });
  dotenv.config({ path: `envs/.env.${process.env.ENV_NAME ?? 'local'}` });
  return new AppConfig(process.env);
}
