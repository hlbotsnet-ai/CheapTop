import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePageDto, UpdatePageDto } from './dto/page.dto';

@Injectable()
export class PagesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(status?: string, search?: string, limit = 50) {
    const where: any = { deleted_at: null };
    if (status) where.status = status;
    if (search) where.title = { contains: search, mode: 'insensitive' };
    const [data, total] = await Promise.all([
      this.prisma.page.findMany({
        where,
        include: { blocks: { orderBy: { position: 'asc' } } },
        orderBy: { created_at: 'desc' },
        take: limit,
      }),
      this.prisma.page.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(id: string) {
    const page = await this.prisma.page.findFirst({
      where: { id, deleted_at: null },
      include: {
        blocks: { orderBy: { position: 'asc' } },
        versions: { orderBy: { version: 'desc' }, take: 10 },
      },
    });
    if (!page) throw new NotFoundException('Page not found');
    return page;
  }

  async findBySlug(slug: string) {
    const page = await this.prisma.page.findFirst({
      where: { slug, deleted_at: null, status: 'published' },
      include: { blocks: { orderBy: { position: 'asc' } } },
    });
    if (!page) throw new NotFoundException('Page not found');
    return page;
  }

  async create(dto: CreatePageDto, userId: string) {
    const existing = await this.prisma.page.findUnique({
      where: { slug: dto.slug },
    });
    if (existing) throw new ConflictException('Slug already in use');

    const { blocks, ...pageData } = dto;

    return this.prisma.page.create({
      data: {
        ...pageData,
        created_by: userId,
        blocks: blocks
          ? { create: blocks }
          : undefined,
      },
      include: { blocks: { orderBy: { position: 'asc' } } },
    });
  }

  async update(id: string, dto: UpdatePageDto, userId: string) {
    const page = await this.prisma.page.findFirst({
      where: { id, deleted_at: null },
    });
    if (!page) throw new NotFoundException('Page not found');

    if (dto.slug && dto.slug !== page.slug) {
      const conflict = await this.prisma.page.findUnique({
        where: { slug: dto.slug },
      });
      if (conflict) throw new ConflictException('Slug already in use');
    }

    const { blocks, ...pageData } = dto;

    // Save current content as a version before updating
    const latestVersion = await this.prisma.pageVersion.findFirst({
      where: { page_id: id },
      orderBy: { version: 'desc' },
    });

    const currentBlocks = await this.prisma.pageBlock.findMany({
      where: { page_id: id },
    });

    await this.prisma.pageVersion.create({
      data: {
        page_id: id,
        version: (latestVersion?.version ?? 0) + 1,
        content: { blocks: currentBlocks },
        created_by: userId,
      },
    });

    if (blocks !== undefined) {
      await this.prisma.pageBlock.deleteMany({ where: { page_id: id } });
    }

    const updateData: any = { ...pageData };
    if (dto.status === 'published' && page.status !== 'published') {
      updateData.published_at = new Date();
    }

    return this.prisma.page.update({
      where: { id },
      data: {
        ...updateData,
        blocks: blocks ? { create: blocks } : undefined,
      },
      include: { blocks: { orderBy: { position: 'asc' } } },
    });
  }

  async remove(id: string) {
    const page = await this.prisma.page.findFirst({
      where: { id, deleted_at: null },
    });
    if (!page) throw new NotFoundException('Page not found');

    await this.prisma.page.update({
      where: { id },
      data: { deleted_at: new Date() },
    });
  }

  async getVersions(id: string) {
    const page = await this.prisma.page.findFirst({
      where: { id, deleted_at: null },
    });
    if (!page) throw new NotFoundException('Page not found');

    return this.prisma.pageVersion.findMany({
      where: { page_id: id },
      orderBy: { version: 'desc' },
    });
  }
}
