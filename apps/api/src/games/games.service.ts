import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateGameCategoryDto,
  UpdateGameCategoryDto,
  CreateGameDto,
  UpdateGameDto,
} from './dto/game.dto';

@Injectable()
export class GamesService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Categories ──────────────────────────────────────────────

  async findAllCategories(activeOnly?: boolean) {
    return this.prisma.gameCategory.findMany({
      where: activeOnly ? { is_active: true } : undefined,
      include: { _count: { select: { games: true } } },
      orderBy: { name: 'asc' },
    });
  }

  async createCategory(dto: CreateGameCategoryDto) {
    return this.prisma.gameCategory.create({ data: dto });
  }

  async updateCategory(id: string, dto: UpdateGameCategoryDto) {
    const cat = await this.prisma.gameCategory.findUnique({ where: { id } });
    if (!cat) throw new NotFoundException('Category not found');
    return this.prisma.gameCategory.update({ where: { id }, data: dto });
  }

  async removeCategory(id: string) {
    const cat = await this.prisma.gameCategory.findUnique({ where: { id } });
    if (!cat) throw new NotFoundException('Category not found');
    await this.prisma.gameCategory.delete({ where: { id } });
  }

  // ─── Games ───────────────────────────────────────────────────

  async findAll(activeOnly?: boolean, categoryId?: string, isFeatured?: boolean, search?: string, limit?: number) {
    return this.prisma.game.findMany({
      where: {
        deleted_at: null,
        ...(activeOnly ? { is_active: true } : {}),
        ...(categoryId ? { category_id: categoryId } : {}),
        ...(isFeatured ? { is_featured: true } : {}),
        ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
      },
      include: { category: true },
      orderBy: { name: 'asc' },
      ...(limit ? { take: limit } : {}),
    });
  }

  async findOne(id: string) {
    const game = await this.prisma.game.findFirst({
      where: { id, deleted_at: null },
      include: { category: true },
    });
    if (!game) throw new NotFoundException('Game not found');
    return game;
  }

  async findBySlug(slug: string) {
    const game = await this.prisma.game.findFirst({
      where: { slug, deleted_at: null, is_active: true },
      include: { category: true },
    });
    if (!game) throw new NotFoundException('Game not found');
    return game;
  }

  async create(dto: CreateGameDto) {
    const exists = await this.prisma.game.findUnique({ where: { slug: dto.slug } });
    if (exists) throw new ConflictException('Slug already in use');
    return this.prisma.game.create({ data: dto, include: { category: true } });
  }

  async update(id: string, dto: UpdateGameDto) {
    const game = await this.prisma.game.findFirst({ where: { id, deleted_at: null } });
    if (!game) throw new NotFoundException('Game not found');

    if (dto.slug && dto.slug !== game.slug) {
      const conflict = await this.prisma.game.findUnique({ where: { slug: dto.slug } });
      if (conflict) throw new ConflictException('Slug already in use');
    }

    return this.prisma.game.update({ where: { id }, data: dto, include: { category: true } });
  }

  async remove(id: string) {
    const game = await this.prisma.game.findFirst({ where: { id, deleted_at: null } });
    if (!game) throw new NotFoundException('Game not found');
    await this.prisma.game.update({
      where: { id },
      data: { deleted_at: new Date(), is_active: false },
    });
  }
}
