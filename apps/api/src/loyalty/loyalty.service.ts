import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EarnPointsDto, RedeemPointsDto } from './dto/loyalty.dto';

@Injectable()
export class LoyaltyService {
  constructor(private readonly prisma: PrismaService) {}

  async getBalance(userId: string) {
    const result = await this.prisma.pointTransaction.aggregate({
      where: { user_id: userId },
      _sum: { amount: true },
    });
    return { user_id: userId, balance: result._sum.amount ?? 0 };
  }

  async getTransactions(userId: string) {
    return this.prisma.pointTransaction.findMany({
      where: { user_id: userId },
      orderBy: { created_at: 'desc' },
      take: 100,
    });
  }

  async earn(dto: EarnPointsDto) {
    const user = await this.prisma.user.findUnique({ where: { id: dto.user_id } });
    if (!user) throw new NotFoundException('User not found');

    return this.prisma.pointTransaction.create({
      data: {
        user_id: dto.user_id,
        type: 'earn',
        amount: dto.amount,
        description: dto.description,
        reference: dto.reference,
      },
    });
  }

  async redeem(userId: string, dto: RedeemPointsDto) {
    const { balance } = await this.getBalance(userId);
    if (balance < dto.amount) {
      throw new BadRequestException('Insufficient points balance');
    }

    return this.prisma.pointTransaction.create({
      data: {
        user_id: userId,
        type: 'redeem',
        amount: -dto.amount,
        description: dto.description,
        reference: dto.reference,
      },
    });
  }
}
