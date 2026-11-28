import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  HealthCheck,
  HealthCheckError,
  HealthCheckService,
  HealthIndicatorResult,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import { SkipThrottle } from '@nestjs/throttler';

import { Public } from '../auth/public.decorator';
import { LifecycleState } from './lifecycle-state';

@Controller('health')
@ApiTags('Health')
@Public()
@SkipThrottle()
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly database: TypeOrmHealthIndicator,
    private readonly lifecycle: LifecycleState,
  ) {}

  /** The process is up. Used by the container's liveness probe. */
  @Get('live')
  live() {
    return { status: 'ok' };
  }

  /** The process can serve traffic: the database answers and shutdown has not started. */
  @Get('ready')
  @HealthCheck()
  ready() {
    return this.health.check([
      (): HealthIndicatorResult => {
        if (this.lifecycle.draining) {
          throw new HealthCheckError('shutting down', { lifecycle: { status: 'down' } });
        }
        return { lifecycle: { status: 'up' } };
      },
      () => this.database.pingCheck('database', { timeout: 3000 }),
    ]);
  }
}
