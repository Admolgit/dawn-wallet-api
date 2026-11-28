import {
  BadRequestException, Injectable, NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { TransactionType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTransferDto } from './dto/create-transfer.dto';

@Injectable()
export class TransfersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateTransferDto) {
    if (dto.fromWalletId === dto.toWalletId) {
      throw new BadRequestException('Source and destination wallets must be different');
    }

    const amountMinor = this.toMinorUnits(dto.amount);
    if (amountMinor <= 0n) throw new BadRequestException('Transfer amount must be greater than zero');
    const reference = `trf_${randomUUID().replace(/-/g, '')}`;
    try {
      return await this.prisma.$transaction(async (tx) => {

        const wallets = await tx.wallet.findMany({
          where: { id: { in: [dto.fromWalletId, dto.toWalletId] } },
        });
        if (wallets.length !== 2) {
          throw new NotFoundException('One or both wallets were not found');
        }
        const source = wallets.find((wallet) => wallet.id === dto.fromWalletId)!;
        const destination = wallets.find((wallet) => wallet.id === dto.toWalletId)!;

        if (source.currency !== destination.currency) {
          throw new BadRequestException('Wallet currencies must match');
        }
        if (source.balanceMinor < amountMinor) {
          throw new BadRequestException('Insufficient wallet balance');
        }
        
        const debit = await tx.wallet.updateMany({
          where: { id: source.id, balanceMinor: { gte: amountMinor } },
          data: { balanceMinor: { decrement: amountMinor } },
        });
        if (debit.count !== 1) {
          throw new BadRequestException('Insufficient wallet balance');
        }
        await tx.wallet.update({
          where: { id: destination.id },
          data: { balanceMinor: { increment: amountMinor } },
        });

        await tx.walletTransaction.createMany({
          data: [
            {
              walletId: source.id, transferReference: reference,
              type: TransactionType.TRANSFER_OUT, amountMinor,
              currency: source.currency, description: dto.description,
            },
            {
              walletId: destination.id, transferReference: reference,
              type: TransactionType.TRANSFER_IN, amountMinor,
              currency: destination.currency, description: dto.description,
            },
          ],
        });

        const response = {
          reference,
          status: 'COMPLETED',
          amount: dto.amount,
          currency: source.currency,
          fromWalletId: source.id,
          toWalletId: destination.id,
          createdAt: new Date().toISOString(),
        };
        return response;
      });
    } catch (error) {
      throw error;
    }
  }

  private toMinorUnits(amount: string): bigint {
    const [whole, fraction = ''] = amount.split('.');
    return BigInt(whole) * 100n + BigInt((fraction + '00').slice(0, 2));
  }
}
