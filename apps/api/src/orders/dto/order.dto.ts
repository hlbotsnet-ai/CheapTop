import {
  IsString,
  IsOptional,
  IsArray,
  ValidateNested,
  IsInt,
  IsIn,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

// ─── Cart ────────────────────────────────────────────────────

export class AddCartItemDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  quantity?: number;
}

// ─── Orders ──────────────────────────────────────────────────

export class CreateOrderItemDto {
  @IsString()
  name: string;

  @IsInt()
  @Min(1)
  quantity: number;
}

export class CreateOrderDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items: CreateOrderItemDto[];

  @IsOptional()
  @IsString()
  coupon_code?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateOrderStatusDto {
  @IsIn(['pending', 'paid', 'processing', 'completed', 'cancelled', 'refunded'])
  status: string;
}

// ─── Payments ────────────────────────────────────────────────

export class InitiatePaymentDto {
  @IsString()
  order_id: string;

  @IsIn(['momo', 'vnpay', 'stripe'])
  provider: string;
}

export class PaymentWebhookDto {
  @IsString()
  provider: string;

  @IsString()
  provider_order_id: string;

  @IsIn(['success', 'failed', 'refunded'])
  status: string;

  @IsOptional()
  raw_response?: any;
}
