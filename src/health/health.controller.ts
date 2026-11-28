import { Controller, Get, Inject } from '@nestjs/common';
import Redis from 'ioredis';
import { PrismaService } from '../prisma/prisma.service';
import { REDIS_CLIENT } from '../redis/redis.constants';

@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  @Get()
  async check() {
    const checks: Record<string, string> = {};
    try {
      await this.prisma.user.findFirst({ select: { id: true } });
      checks.database = 'ok';
    } catch {
      checks.database = 'error';
    }
    try {
      if (this.redis.status === 'wait') await this.redis.connect();
      await this.redis.ping(); checks.redis = 'ok';
    } catch { checks.redis = 'error'; }
    const healthy = Object.values(checks).every((value) => value === 'ok');
    return { status: healthy ? 'ok' : 'degraded', checks };
  }
}
