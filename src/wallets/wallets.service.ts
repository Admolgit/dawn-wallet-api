import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWalletDto } from './dto/create-wallet.dto';

@Injectable()
export class WalletsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateWalletDto) {
    const user = await this.prisma.user.upsert({
      where: { email: dto.email.toLowerCase() },
      update: {},
      create: { email: dto.email.toLowerCase() },
    });
    try {
      const wallet = await this.prisma.wallet.create({
        data: { userId: user.id, currency: dto.currency },
      });
      return this.present(wallet);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('A wallet already exists for this user and currency');
      }
      throw error;
    }
  }

  async findOne(walletId: string) {
    const wallet = await this.prisma.wallet.findUnique({ where: { id: walletId } });
    if (!wallet) throw new NotFoundException('Wallet not found');
    return this.present(wallet);
  }

  private present(wallet: { id: string; userId: string; currency: string; balanceMinor: bigint; createdAt: Date }) {
    return {
      id: wallet.id,
      userId: wallet.userId,
      currency: wallet.currency,
      balanceMinor: wallet.balanceMinor.toString(),
      balance: (Number(wallet.balanceMinor) / 100).toFixed(2),
      createdAt: wallet.createdAt,
    };
  }
}
