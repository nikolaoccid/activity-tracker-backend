import { AppConfig, ConfigError } from './app-config';

const valid = {
  DATABASE_HOST: 'localhost',
  DATABASE_NAME: 'activity_tracker',
  DATABASE_USERNAME: 'activity',
  DATABASE_PASSWORD: 'secret',
  JWT_SECRET: 'a-long-enough-secret-value',
};

describe('AppConfig', () => {
  it('applies safe defaults to everything that is optional', () => {
    const config = new AppConfig(valid);

    expect(config.port).toBe(3001);
    expect(config.environment).toBe('development');
    expect(config.database).toMatchObject({
      port: 5432,
      ssl: true,
      runMigrations: true,
      poolSize: 10,
    });
    expect(config.http.corsOrigins).toEqual(['http://localhost:5173']);
    expect(config.auth.jwtExpiresIn).toBe('30d');
  });

  it('reads the established variable names', () => {
    const config = new AppConfig({
      ...valid,
      PORT: '8080',
      DATABASE_PORT: '13947',
      DATABASE_DISABLE_SSL: 'true',
      CORS_ORIGINS: 'https://a.example.com, https://b.example.com',
    });

    expect(config.port).toBe(8080);
    expect(config.database.port).toBe(13947);
    expect(config.database.ssl).toBe(false);
    expect(config.http.corsOrigins).toEqual(['https://a.example.com', 'https://b.example.com']);
  });

  it('ignores variables it does not know, such as the retired SESSION_SECRET', () => {
    expect(() => new AppConfig({ ...valid, SESSION_SECRET: 'old' })).not.toThrow();
  });

  it('names every missing or invalid variable at once', () => {
    const attempt = () => new AppConfig({ JWT_SECRET: 'short', PORT: 'abc' });

    expect(attempt).toThrow(ConfigError);
    expect(attempt).toThrow(/DATABASE_HOST/);
    expect(attempt).toThrow(/DATABASE_PASSWORD/);
    expect(attempt).toThrow(/JWT_SECRET: must be at least 16 characters/);
    expect(attempt).toThrow(/PORT/);
  });

  it('has no default for secrets', () => {
    const withoutSecret: Record<string, string | undefined> = { ...valid };
    delete withoutSecret.JWT_SECRET;

    expect(() => new AppConfig(withoutSecret)).toThrow(/JWT_SECRET/);
  });
});
