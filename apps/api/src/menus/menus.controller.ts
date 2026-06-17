import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { MenusService } from './menus.service';
import {
  CreateMenuDto,
  UpdateMenuDto,
  CreateMenuItemDto,
  UpdateMenuItemDto,
} from './dto/menu.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';

@Controller('api/v1/menus')
export class MenusController {
  constructor(private readonly menusService: MenusService) {}

  @Get()
  findAll() {
    return this.menusService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.menusService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('menus:create')
  create(@Body() dto: CreateMenuDto) {
    return this.menusService.create(dto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('menus:update')
  update(@Param('id') id: string, @Body() dto: UpdateMenuDto) {
    return this.menusService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('menus:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.menusService.remove(id);
  }

  // ─── Menu Items ──────────────────────────────────────────────

  @Post(':id/items')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('menus:update')
  addItem(@Param('id') id: string, @Body() dto: CreateMenuItemDto) {
    return this.menusService.addItem(id, dto);
  }

  @Put('items/:itemId')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('menus:update')
  updateItem(@Param('itemId') itemId: string, @Body() dto: UpdateMenuItemDto) {
    return this.menusService.updateItem(itemId, dto);
  }

  @Delete('items/:itemId')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('menus:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeItem(@Param('itemId') itemId: string) {
    return this.menusService.removeItem(itemId);
  }
}
