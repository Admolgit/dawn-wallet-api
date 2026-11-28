import { IsInt, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateTransferDto {
  @IsString()
  fromWalletId: string;

  @IsString()
  toWalletId: string;

  // Amount in major currency units, with at most two decimal places.
  @Matches(/^(0|[1-9]\d{0,11})(\.\d{1,2})?$/)
  amount: string;

  @IsOptional()
  @IsString()
  @MaxLength(140)
  description?: string;
}
