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
import { BuilderService } from './builder.service';
import { CreateTemplateDto, UpdateTemplateDto } from './dto/builder.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('api/v1/builder/templates')
export class BuilderController {
  constructor(private readonly builderService: BuilderService) {}

  @Get()
  findAll() {
    return this.builderService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.builderService.findOne(id);
  }

  @Get(':id/export')
  exportTemplate(@Param('id') id: string) {
    return this.builderService.exportTemplate(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('pages:create')
  create(@Body() dto: CreateTemplateDto, @CurrentUser() user: any) {
    return this.builderService.create(dto, user.id);
  }

  @Post('import')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('pages:create')
  importTemplate(@Body() body: any, @CurrentUser() user: any) {
    return this.builderService.importTemplate(body, user.id);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('pages:update')
  update(@Param('id') id: string, @Body() dto: UpdateTemplateDto) {
    return this.builderService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('pages:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.builderService.remove(id);
  }
}
