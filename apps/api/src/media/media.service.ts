import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateFolderDto, UpdateFolderDto } from './dto/media.dto';
import * as path from 'path';
import * as fs from 'fs';

@Injectable()
export class MediaService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Media ───────────────────────────────────────────────────

  async findAll(folderId?: string, search?: string, limit = 100) {
    const where: any = { folder_id: folderId ?? null };
    if (search) where.original_name = { contains: search, mode: 'insensitive' };
    const [data, total] = await Promise.all([
      this.prisma.media.findMany({ where, orderBy: { created_at: 'desc' }, take: limit }),
      this.prisma.media.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(id: string) {
    const media = await this.prisma.media.findUnique({ where: { id } });
    if (!media) throw new NotFoundException('Media not found');
    return media;
  }

  async upload(file: Express.Multer.File, folderId: string | undefined, userId: string) {
    if (!file) throw new BadRequestException('No file provided');

    const url = `/uploads/${file.filename}`;

    return this.prisma.media.create({
      data: {
        filename: file.filename,
        original_name: file.originalname,
        mime_type: file.mimetype,
        size: file.size,
        url,
        folder_id: folderId ?? null,
        uploaded_by: userId,
      },
    });
  }

  async remove(id: string) {
    const media = await this.prisma.media.findUnique({ where: { id } });
    if (!media) throw new NotFoundException('Media not found');

    const uploadDir = process.env.UPLOAD_DIR ?? 'uploads';
    const filePath = path.join(uploadDir, media.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await this.prisma.media.delete({ where: { id } });
  }

  // ─── Folders ─────────────────────────────────────────────────

  async findFolders(parentId?: string) {
    return this.prisma.folder.findMany({
      where: { parent_id: parentId ?? null },
      include: { _count: { select: { media: true, children: true } } },
      orderBy: { name: 'asc' },
    });
  }

  async createFolder(dto: CreateFolderDto) {
    if (dto.parent_id) {
      const parent = await this.prisma.folder.findUnique({
        where: { id: dto.parent_id },
      });
      if (!parent) throw new NotFoundException('Parent folder not found');
    }
    return this.prisma.folder.create({ data: dto });
  }

  async updateFolder(id: string, dto: UpdateFolderDto) {
    const folder = await this.prisma.folder.findUnique({ where: { id } });
    if (!folder) throw new NotFoundException('Folder not found');

    if (dto.parent_id === id) {
      throw new BadRequestException('A folder cannot be its own parent');
    }

    return this.prisma.folder.update({ where: { id }, data: dto });
  }

  async removeFolder(id: string) {
    const folder = await this.prisma.folder.findUnique({
      where: { id },
      include: { _count: { select: { media: true, children: true } } },
    });
    if (!folder) throw new NotFoundException('Folder not found');

    if (folder._count.media > 0 || folder._count.children > 0) {
      throw new BadRequestException('Folder is not empty');
    }

    await this.prisma.folder.delete({ where: { id } });
  }
}
