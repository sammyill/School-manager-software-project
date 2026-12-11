import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { ApiExceptionFilter } from './common/api-error';
import { RUNTIME_CONFIG, type RuntimeConfig } from './config/runtime-config';

export async function createIdentityApp(): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
    abortOnError: false,
  });

  const config = app.get<RuntimeConfig>(RUNTIME_CONFIG);

  app.setGlobalPrefix('api/v1');
  app.use(cookieParser());
  app.useGlobalFilters(new ApiExceptionFilter());
  app.enableCors({
    origin: config.corsAllowedOrigins,
    credentials: true,
  });

  // Trigger OnApplicationBootstrap (startup guard + dev fixture seeding) before listening.
  try {
    await app.init();
  } catch (error) {
    await app.close();
    throw error;
  }

  return app;
}
