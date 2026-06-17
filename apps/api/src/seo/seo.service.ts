import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpsertSeoDto } from './dto/seo.dto';

@Injectable()
export class SeoService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.seoMeta.findMany({ orderBy: [{ resource: 'asc' }, { updated_at: 'desc' }] });
  }

  async findByResource(resource: string, resourceId: string) {
    const meta = await this.prisma.seoMeta.findUnique({
      where: { resource_resource_id: { resource, resource_id: resourceId } },
    });
    if (!meta) throw new NotFoundException('SEO meta not found');
    return meta;
  }

  async upsert(resource: string, resourceId: string, dto: UpsertSeoDto) {
    return this.prisma.seoMeta.upsert({
      where: { resource_resource_id: { resource, resource_id: resourceId } },
      create: {
        resource,
        resource_id: resourceId,
        ...dto,
      },
      update: dto,
    });
  }

  async remove(resource: string, resourceId: string) {
    const meta = await this.prisma.seoMeta.findUnique({
      where: { resource_resource_id: { resource, resource_id: resourceId } },
    });
    if (!meta) throw new NotFoundException('SEO meta not found');
    await this.prisma.seoMeta.delete({
      where: { resource_resource_id: { resource, resource_id: resourceId } },
    });
  }
}
