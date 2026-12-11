import 'dotenv/config';
import 'reflect-metadata';
import { createIdentityApp } from './app-factory';
import { RUNTIME_CONFIG, type RuntimeConfig } from './config/runtime-config';

async function bootstrap(): Promise<void> {
  const app = await createIdentityApp();
  const config = app.get<RuntimeConfig>(RUNTIME_CONFIG);
  await app.listen(config.port);
  console.log(
    `School Manager Identity listening on http://localhost:${config.port}/api/v1 (APP_ENV=${config.appEnv})`,
  );
}

bootstrap().catch((error: unknown) => {
  console.error('Identity service failed to start:', error);
  process.exit(1);
});
