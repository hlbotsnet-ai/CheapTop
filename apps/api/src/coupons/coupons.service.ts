import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCouponDto, UpdateCouponDto, ValidateCouponDto } from './dto/coupon.dto';

@Injectable()
export class CouponsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.coupon.findMany({ orderBy: { created_at: 'desc' } });
  }

  async findOne(id: string) {
    const coupon = await this.prisma.coupon.findUnique({ where: { id } });
    if (!coupon) throw new NotFoundException('Coupon not found');
    return coupon;
  }

  async create(dto: CreateCouponDto) {
    return this.prisma.coupon.create({
      data: {
        ...dto,
        starts_at: dto.starts_at ? new Date(dto.starts_at) : undefined,
        expires_at: dto.expires_at ? new Date(dto.expires_at) : undefined,
      },
    });
  }

  async update(id: string, dto: UpdateCouponDto) {
    const coupon = await this.prisma.coupon.findUnique({ where: { id } });
    if (!coupon) throw new NotFoundException('Coupon not found');
    return this.prisma.coupon.update({
      where: { id },
      data: {
        ...dto,
        starts_at: dto.starts_at ? new Date(dto.starts_at) : undefined,
        expires_at: dto.expires_at ? new Date(dto.expires_at) : undefined,
      },
    });
  }

  async remove(id: string) {
    const coupon = await this.prisma.coupon.findUnique({ where: { id } });
    if (!coupon) throw new NotFoundException('Coupon not found');
    await this.prisma.coupon.delete({ where: { id } });
  }

  async validate(dto: ValidateCouponDto) {
    const now = new Date();
    const coupon = await this.prisma.coupon.findUnique({
      where: { code: dto.code },
    });

    if (!coupon) throw new BadRequestException('Coupon not found');
    if (!coupon.is_active) throw new BadRequestException('Coupon is inactive');
    if (coupon.starts_at && coupon.starts_at > now) throw new BadRequestException('Coupon not yet valid');
    if (coupon.expires_at && coupon.expires_at < now) throw new BadRequestException('Coupon has expired');
    if (coupon.usage_limit !== null && coupon.usage_count >= coupon.usage_limit) {
      throw new BadRequestException('Coupon usage limit reached');
    }
    if (dto.order_total < Number(coupon.min_order_total)) {
      throw new BadRequestException(
        `Minimum order total is ${coupon.min_order_total}`,
      );
    }

    const discountAmount =
      coupon.type === 'percent'
        ? (dto.order_total * Number(coupon.value)) / 100
        : Math.min(Number(coupon.value), dto.order_total);

    return {
      valid: true,
      coupon,
      discount_amount: discountAmount,
      final_total: dto.order_total - discountAmount,
    };
  }

  async getRedemptions(couponId: string) {
    const coupon = await this.prisma.coupon.findUnique({ where: { id: couponId } });
    if (!coupon) throw new NotFoundException('Coupon not found');
    return this.prisma.couponRedemption.findMany({
      where: { coupon_id: couponId },
      orderBy: { created_at: 'desc' },
    });
  }
}
