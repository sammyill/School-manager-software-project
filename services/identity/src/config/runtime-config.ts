import { z } from 'zod';

export const RUNTIME_CONFIG = Symbol('RUNTIME_CONFIG');

export type AppEnvironment = 'development' | 'test' | 'staging' | 'production';

export interface RuntimeConfig {
  appEnv: AppEnvironment;
  enableDevFixtures: boolean;
  devFixturePassword: string | null;
  databaseUrl: string;
  port: number;
  corsAllowedOrigins: string[];
  sessionTtlSeconds: number;
  adminSessionTtlSeconds: number;
  cookieSecure: boolean;
}

export const DEFAULT_DEV_FIXTURE_PASSWORD = 'school-dev-2026!';

const BooleanEnvSchema = z.enum(['true', 'false']).transform((v) => v === 'true');

const PositiveIntEnvSchema = z
  .string()
  .regex(/^\d+$/, 'Must be a positive integer')
  .transform((v) => Number.parseInt(v, 10))
  .refine((v) => Number.isFinite(v) && v > 0, 'Must be greater than zero');

const RawEnvSchema = z.object({
  APP_ENV: z.enum(['development', 'test', 'staging', 'production']),
  ENABLE_DEV_FIXTURES: BooleanEnvSchema.optional().default('false'),
  DEV_FIXTURE_PASSWORD: z.string().min(8).optional(),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  PORT: PositiveIntEnvSchema.optional().default('4300'),
  CORS_ALLOWED_ORIGINS: z
    .string()
    .optional()
    .default('http://localhost:4301,http://localhost:4302'),
  SESSION_TTL_SECONDS: PositiveIntEnvSchema.optional().default('28800'),
  ADMIN_SESSION_TTL_SECONDS: PositiveIntEnvSchema.optional().default('3600'),
  COOKIE_SECURE: BooleanEnvSchema.optional(),
});

export function isFixtureAllowedEnvironment(appEnv: AppEnvironment): boolean {
  return appEnv === 'development' || appEnv === 'test';
}

export function parseRuntimeConfig(
  env: Record<string, string | undefined> = process.env,
): RuntimeConfig {
  const parsed = RawEnvSchema.safeParse({
    APP_ENV: env.APP_ENV,
    ENABLE_DEV_FIXTURES: env.ENABLE_DEV_FIXTURES,
    DEV_FIXTURE_PASSWORD:
      env.DEV_FIXTURE_PASSWORD === '' ? undefined : env.DEV_FIXTURE_PASSWORD,
    DATABASE_URL: env.DATABASE_URL,
    PORT: env.PORT === '' ? undefined : env.PORT,
    CORS_ALLOWED_ORIGINS: env.CORS_ALLOWED_ORIGINS,
    SESSION_TTL_SECONDS:
      env.SESSION_TTL_SECONDS === '' ? undefined : env.SESSION_TTL_SECONDS,
    ADMIN_SESSION_TTL_SECONDS:
      env.ADMIN_SESSION_TTL_SECONDS === ''
        ? undefined
        : env.ADMIN_SESSION_TTL_SECONDS,
    COOKIE_SECURE: env.COOKIE_SECURE === '' ? undefined : env.COOKIE_SECURE,
  });

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid runtime configuration: ${details}`);
  }

  const data = parsed.data;
  const fixturesAllowedEnv = isFixtureAllowedEnvironment(data.APP_ENV);

  if (data.ENABLE_DEV_FIXTURES && !fixturesAllowedEnv) {
    throw new Error(
      `Refusing to start: ENABLE_DEV_FIXTURES=true is prohibited when APP_ENV=${data.APP_ENV}.`,
    );
  }

  const cookieSecure =
    data.APP_ENV === 'production' || data.APP_ENV === 'staging'
      ? true
      : (data.COOKIE_SECURE ?? false);

  const corsAllowedOrigins = data.CORS_ALLOWED_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  return {
    appEnv: data.APP_ENV,
    enableDevFixtures: data.ENABLE_DEV_FIXTURES,
    devFixturePassword: data.ENABLE_DEV_FIXTURES
      ? (data.DEV_FIXTURE_PASSWORD ?? DEFAULT_DEV_FIXTURE_PASSWORD)
      : null,
    databaseUrl: data.DATABASE_URL,
    port: data.PORT,
    corsAllowedOrigins,
    sessionTtlSeconds: data.SESSION_TTL_SECONDS,
    adminSessionTtlSeconds: data.ADMIN_SESSION_TTL_SECONDS,
    cookieSecure,
  };
}
