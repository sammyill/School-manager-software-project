import {
  DEFAULT_DEV_FIXTURE_PASSWORD,
  parseRuntimeConfig,
} from '../../src/config/runtime-config';

describe('parseRuntimeConfig', () => {
  const baseDbUrl = 'postgresql://postgres:postgres@localhost:5432/identity_dev';

  it('rejects missing or invalid APP_ENV', () => {
    expect(() =>
      parseRuntimeConfig({
        DATABASE_URL: baseDbUrl,
      }),
    ).toThrow(/Invalid runtime configuration/);

    expect(() =>
      parseRuntimeConfig({
        APP_ENV: 'local',
        DATABASE_URL: baseDbUrl,
      }),
    ).toThrow(/Invalid runtime configuration/);
  });

  it('rejects ENABLE_DEV_FIXTURES=true in production and staging', () => {
    expect(() =>
      parseRuntimeConfig({
        APP_ENV: 'production',
        ENABLE_DEV_FIXTURES: 'true',
        DATABASE_URL: baseDbUrl,
      }),
    ).toThrow(/prohibited when APP_ENV=production/);

    expect(() =>
      parseRuntimeConfig({
        APP_ENV: 'staging',
        ENABLE_DEV_FIXTURES: 'true',
        DATABASE_URL: baseDbUrl,
      }),
    ).toThrow(/prohibited when APP_ENV=staging/);
  });

  it('accepts development with fixtures enabled and uses default dev password if omitted', () => {
    const config = parseRuntimeConfig({
      APP_ENV: 'development',
      ENABLE_DEV_FIXTURES: 'true',
      DATABASE_URL: baseDbUrl,
    });

    expect(config.appEnv).toBe('development');
    expect(config.enableDevFixtures).toBe(true);
    expect(config.devFixturePassword).toBe(DEFAULT_DEV_FIXTURE_PASSWORD);
    expect(config.cookieSecure).toBe(false);
  });

  it('forces secure cookies in production and clears devFixturePassword when disabled', () => {
    const config = parseRuntimeConfig({
      APP_ENV: 'production',
      ENABLE_DEV_FIXTURES: 'false',
      COOKIE_SECURE: 'false',
      DATABASE_URL: baseDbUrl,
    });

    expect(config.appEnv).toBe('production');
    expect(config.enableDevFixtures).toBe(false);
    expect(config.devFixturePassword).toBeNull();
    expect(config.cookieSecure).toBe(true);
  });
});
