import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { GamesService } from './games.service';
import {
  CreateGameCategoryDto,
  UpdateGameCategoryDto,
  CreateGameDto,
  UpdateGameDto,
} from './dto/game.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';

@Controller('api/v1')
export class GamesController {
  constructor(private readonly gamesService: GamesService) {}

  // ─── Categories ──────────────────────────────────────────────

  @Get('game-categories')
  findAllCategories(@Query('active') active?: string) {
    return this.gamesService.findAllCategories(active === 'true');
  }

  @Post('game-categories')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('games:create')
  createCategory(@Body() dto: CreateGameCategoryDto) {
    return this.gamesService.createCategory(dto);
  }

  @Put('game-categories/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('games:update')
  updateCategory(@Param('id') id: string, @Body() dto: UpdateGameCategoryDto) {
    return this.gamesService.updateCategory(id, dto);
  }

  @Delete('game-categories/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('games:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeCategory(@Param('id') id: string) {
    return this.gamesService.removeCategory(id);
  }

  // ─── Games ───────────────────────────────────────────────────

  @Get('games')
  findAll(
    @Query('active') active?: string,
    @Query('category_id') categoryId?: string,
    @Query('is_featured') isFeatured?: string,
    @Query('search') search?: string,
    @Query('limit') limit?: string,
  ) {
    return this.gamesService.findAll(
      active === 'true',
      categoryId,
      isFeatured === 'true',
      search,
      limit ? parseInt(limit, 10) : undefined,
    );
  }

  @Get('games/slug/:slug')
  findBySlug(@Param('slug') slug: string) {
    return this.gamesService.findBySlug(slug);
  }

  @Get('games/:id')
  findOne(@Param('id') id: string) {
    return this.gamesService.findOne(id);
  }

  @Post('games')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('games:create')
  create(@Body() dto: CreateGameDto) {
    return this.gamesService.create(dto);
  }

  @Put('games/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('games:update')
  update(@Param('id') id: string, @Body() dto: UpdateGameDto) {
    return this.gamesService.update(id, dto);
  }

  @Delete('games/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('games:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.gamesService.remove(id);
  }
}
