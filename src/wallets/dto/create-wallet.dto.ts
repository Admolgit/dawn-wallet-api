import { IsIn, IsString, Matches } from 'class-validator';

export class CreateWalletDto {
  @IsString()
  @Matches(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)
  email: string;

  @IsIn(['NGN', 'USD', 'GBP'])
  currency: string;
}
