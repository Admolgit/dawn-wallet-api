import { Module } from '@nestjs/common';
import { TransfersController } from './transfers.controller';
import { TransfersService } from './transfers.service';
import { RedisRateLimitGuard } from '../common/redis-rate-limit.guard';

@Module({
  controllers: [TransfersController],
  providers: [TransfersService, RedisRateLimitGuard],
})
export class TransfersModule {}
