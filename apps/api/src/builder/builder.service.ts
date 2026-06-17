import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTemplateDto, UpdateTemplateDto } from './dto/builder.dto';

@Injectable()
export class BuilderService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.pageTemplate.findMany({
      orderBy: { created_at: 'desc' },
    });
  }

  async findOne(id: string) {
    const template = await this.prisma.pageTemplate.findUnique({ where: { id } });
    if (!template) throw new NotFoundException('Template not found');
    return template;
  }

  async create(dto: CreateTemplateDto, userId: string) {
    return this.prisma.pageTemplate.create({
      data: {
        name: dto.name,
        description: dto.description,
        thumbnail_url: dto.thumbnail_url,
        blocks: dto.blocks,
        created_by: userId,
      },
    });
  }

  async update(id: string, dto: UpdateTemplateDto) {
    const template = await this.prisma.pageTemplate.findUnique({ where: { id } });
    if (!template) throw new NotFoundException('Template not found');
    return this.prisma.pageTemplate.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.thumbnail_url !== undefined && { thumbnail_url: dto.thumbnail_url }),
        ...(dto.blocks !== undefined && { blocks: dto.blocks }),
      },
    });
  }

  async remove(id: string) {
    const template = await this.prisma.pageTemplate.findUnique({ where: { id } });
    if (!template) throw new NotFoundException('Template not found');
    await this.prisma.pageTemplate.delete({ where: { id } });
  }

  async exportTemplate(id: string) {
    const template = await this.findOne(id);
    return {
      name: template.name,
      description: template.description,
      blocks: template.blocks,
      exported_at: new Date().toISOString(),
    };
  }

  async importTemplate(payload: any, userId: string) {
    return this.prisma.pageTemplate.create({
      data: {
        name: payload.name ?? 'Imported Template',
        description: payload.description,
        blocks: payload.blocks ?? [],
        created_by: userId,
      },
    });
  }
}
