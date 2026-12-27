import { Controller, Get } from '@nestjs/common';
import { ApiSecurity } from '@nestjs/swagger';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';
import { Public } from '../common/auth/public.decorator';
import { DatabaseHealthIndicator } from './database.health';

// Empty requirement: the documentation shows these routes as open.
@Public()
@ApiSecurity({})
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly database: DatabaseHealthIndicator,
  ) {}

  /** The process is running. Does not check dependencies. */
  @Get('live')
  live() {
    return { status: 'ok' };
  }

  /** The API can serve requests. */
  @Get('ready')
  @HealthCheck()
  ready() {
    return this.health.check([() => this.database.isHealthy('database')]);
  }
}
