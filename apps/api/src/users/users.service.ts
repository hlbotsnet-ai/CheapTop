import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto, UpdateUserDto, AssignRolesDto } from './dto/user.dto';

const USER_SELECT = {
  id: true,
  email: true,
  full_name: true,
  avatar_url: true,
  is_active: true,
  is_email_verified: true,
  totp_enabled: true,
  created_at: true,
  updated_at: true,
  roles: { include: { role: true } },
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(search?: string, limit = 50) {
    const where: any = { deleted_at: null };
    if (search) {
      where.OR = [
        { full_name: { contains: search, mode: 'insensitive' } },
        { email:     { contains: search, mode: 'insensitive' } },
      ];
    }
    const [data, total] = await Promise.all([
      this.prisma.user.findMany({ where, select: USER_SELECT, orderBy: { created_at: 'desc' }, take: limit }),
      this.prisma.user.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, deleted_at: null },
      select: USER_SELECT,
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateProfile(id: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.findFirst({
      where: { id, deleted_at: null },
    });
    if (!user) throw new NotFoundException('User not found');
    return this.prisma.user.update({
      where: { id },
      data: dto,
      select: USER_SELECT,
    });
  }

  async update(id: string, dto: UpdateUserDto) {
    const user = await this.prisma.user.findFirst({
      where: { id, deleted_at: null },
    });
    if (!user) throw new NotFoundException('User not found');
    return this.prisma.user.update({
      where: { id },
      data: dto,
      select: USER_SELECT,
    });
  }

  async remove(id: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, deleted_at: null },
    });
    if (!user) throw new NotFoundException('User not found');
    // Hard delete — cascades to: user_roles, refresh_tokens, password_reset_tokens,
    // email_verification_tokens, orders (+ order_items, payment), point_transactions.
    // audit_logs and support_conversations keep their rows but user_id is set to NULL.
    await this.prisma.user.delete({ where: { id } });
  }

  async assignRoles(id: string, dto: AssignRolesDto) {
    const user = await this.prisma.user.findFirst({
      where: { id, deleted_at: null },
    });
    if (!user) throw new NotFoundException('User not found');

    await this.prisma.userRole.deleteMany({ where: { user_id: id } });
    await this.prisma.userRole.createMany({
      data: dto.role_ids.map((role_id) => ({ user_id: id, role_id })),
    });

    return this.findOne(id);
  }
}
