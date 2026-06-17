import { IsString, IsOptional, IsArray, ValidateNested, IsNumber, IsIn, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateSupportOrderItemDto {
  @IsString()
  name: string;

  @IsNumber()
  @Min(1)
  quantity: number;

  @IsNumber()
  @Min(0)
  unit_price: number;
}

export class CreateSupportOrderDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateSupportOrderItemDto)
  items: CreateSupportOrderItemDto[];

  @IsOptional()
  @IsString()
  notes?: string;

  @IsIn(['manual_qr', 'manual_crypto'])
  payment_method: 'manual_qr' | 'manual_crypto';

  @IsOptional()
  @IsString()
  qr_image_url?: string;

  @IsOptional()
  @IsString()
  crypto_address?: string;

  @IsNumber()
  @Min(0)
  amount_usd: number;
}

export class UploadPaymentProofDto {
  @IsString()
  proof_url: string;
}
