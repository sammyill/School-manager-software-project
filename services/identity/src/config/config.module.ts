import { Global, Module } from '@nestjs/common';
import {
  parseRuntimeConfig,
  RUNTIME_CONFIG,
  type RuntimeConfig,
} from './runtime-config';

@Global()
@Module({
  providers: [
    {
      provide: RUNTIME_CONFIG,
      useFactory: (): RuntimeConfig => parseRuntimeConfig(process.env),
    },
  ],
  exports: [RUNTIME_CONFIG],
})
export class ConfigModule {}
