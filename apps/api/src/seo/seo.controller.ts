import {
  Controller,
  Get,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { SeoService } from './seo.service';
import { UpsertSeoDto } from './dto/seo.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';

@Controller('api/v1/seo')
export class SeoController {
  constructor(private readonly seoService: SeoService) {}

  @Get()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('seo:update')
  findAll() {
    return this.seoService.findAll();
  }

  @Get(':resource/:resourceId')
  findByResource(
    @Param('resource') resource: string,
    @Param('resourceId') resourceId: string,
  ) {
    return this.seoService.findByResource(resource, resourceId);
  }

  @Put(':resource/:resourceId')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('seo:update')
  upsert(
    @Param('resource') resource: string,
    @Param('resourceId') resourceId: string,
    @Body() dto: UpsertSeoDto,
  ) {
    return this.seoService.upsert(resource, resourceId, dto);
  }

  @Delete(':resource/:resourceId')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('seo:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('resource') resource: string,
    @Param('resourceId') resourceId: string,
  ) {
    return this.seoService.remove(resource, resourceId);
  }
}
