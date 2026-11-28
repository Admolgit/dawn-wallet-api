import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { RedisRateLimitGuard } from '../common/redis-rate-limit.guard';
import { CreateTransferDto } from './dto/create-transfer.dto';
import { TransfersService } from './transfers.service';

@Controller('transfers')
@UseGuards(RedisRateLimitGuard)
export class TransfersController {
  constructor(private readonly transfers: TransfersService) {}

  @Post()
  create(
    @Body() dto: CreateTransferDto,
  ) {
    return this.transfers.create(dto);
  }
}
