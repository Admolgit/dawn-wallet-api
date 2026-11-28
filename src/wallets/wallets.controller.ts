import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CreateWalletDto } from './dto/create-wallet.dto';
import { WalletsService } from './wallets.service';

@Controller('wallets')
export class WalletsController {
  constructor(private readonly wallets: WalletsService) {}

  @Post()
  create(@Body() dto: CreateWalletDto) { return this.wallets.create(dto); }

  @Get(':walletId')
  findOne(@Param('walletId') walletId: string) { return this.wallets.findOne(walletId); }
}
