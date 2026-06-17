import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateMenuDto,
  UpdateMenuDto,
  CreateMenuItemDto,
  UpdateMenuItemDto,
} from './dto/menu.dto';

@Injectable()
export class MenusService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Menus ───────────────────────────────────────────────────

  async findAll() {
    return this.prisma.menu.findMany({
      include: {
        items: {
          where: { parent_id: null },
          orderBy: { position: 'asc' },
          include: {
            children: { orderBy: { position: 'asc' } },
          },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const menu = await this.prisma.menu.findUnique({
      where: { id },
      include: {
        items: {
          orderBy: { position: 'asc' },
          include: {
            children: { orderBy: { position: 'asc' } },
          },
        },
      },
    });
    if (!menu) throw new NotFoundException('Menu not found');
    return menu;
  }

  async create(dto: CreateMenuDto) {
    const { items, ...menuData } = dto;
    return this.prisma.menu.create({
      data: {
        ...menuData,
        items: items ? { create: items } : undefined,
      },
      include: {
        items: { orderBy: { position: 'asc' } },
      },
    });
  }

  async update(id: string, dto: UpdateMenuDto) {
    const menu = await this.prisma.menu.findUnique({ where: { id } });
    if (!menu) throw new NotFoundException('Menu not found');
    return this.prisma.menu.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    const menu = await this.prisma.menu.findUnique({ where: { id } });
    if (!menu) throw new NotFoundException('Menu not found');
    await this.prisma.menu.delete({ where: { id } });
  }

  // ─── Menu Items ──────────────────────────────────────────────

  async addItem(menuId: string, dto: CreateMenuItemDto) {
    const menu = await this.prisma.menu.findUnique({ where: { id: menuId } });
    if (!menu) throw new NotFoundException('Menu not found');

    return this.prisma.menuItem.create({
      data: { ...dto, menu_id: menuId },
    });
  }

  async updateItem(itemId: string, dto: UpdateMenuItemDto) {
    const item = await this.prisma.menuItem.findUnique({ where: { id: itemId } });
    if (!item) throw new NotFoundException('Menu item not found');
    return this.prisma.menuItem.update({ where: { id: itemId }, data: dto });
  }

  async removeItem(itemId: string) {
    const item = await this.prisma.menuItem.findUnique({ where: { id: itemId } });
    if (!item) throw new NotFoundException('Menu item not found');
    await this.prisma.menuItem.delete({ where: { id: itemId } });
  }
}
