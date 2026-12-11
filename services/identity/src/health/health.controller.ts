import { Controller, Get, Inject } from '@nestjs/common';
import { RUNTIME_CONFIG, type RuntimeConfig } from '../config/runtime-config';

@Controller('health')
export class HealthController {
  constructor(
    @Inject(RUNTIME_CONFIG) private readonly config: RuntimeConfig,
  ) {}

  @Get()
  check() {
    return {
      status: 'ok',
      service: 'identity',
      environment: this.config.appEnv,
    };
  }
}
