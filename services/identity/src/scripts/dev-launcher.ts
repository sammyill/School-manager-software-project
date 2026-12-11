import 'dotenv/config';
import 'reflect-metadata';
import { DEFAULT_DEV_FIXTURE_PASSWORD, parseRuntimeConfig } from '../config/runtime-config';
import { runMigrationsForUrl } from '../db/migrate';
import { createIdentityApp } from '../app-factory';

async function main(): Promise<void> {
  // Default local developer launcher sets development runtime with fixtures enabled explicitly.
  process.env.APP_ENV = process.env.APP_ENV ?? 'development';
  process.env.ENABLE_DEV_FIXTURES = process.env.ENABLE_DEV_FIXTURES ?? 'true';
  process.env.DEV_FIXTURE_PASSWORD =
    process.env.DEV_FIXTURE_PASSWORD ?? DEFAULT_DEV_FIXTURE_PASSWORD;

  const config = parseRuntimeConfig(process.env);
  await runMigrationsForUrl(config.databaseUrl);

  const app = await createIdentityApp();
  await app.listen(config.port);
  console.log(
    `School Manager Identity (dev) listening on http://localhost:${config.port}/api/v1 (fixtures=${String(config.enableDevFixtures)})`,
  );
}

main().catch((error: unknown) => {
  console.error('Identity development launcher failed:', error);
  process.exit(1);
});
