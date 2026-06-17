import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { randomUUID } from 'crypto';
import { MediaService } from './media.service';
import { CreateFolderDto, UpdateFolderDto } from './dto/media.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

const storage = diskStorage({
  destination: process.env.UPLOAD_DIR ?? 'uploads',
  filename: (_req, file, cb) => {
    const unique = randomUUID();
    cb(null, `${unique}${extname(file.originalname)}`);
  },
});

@Controller('api/v1/media')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  // ─── Media ───────────────────────────────────────────────────

  @Get()
  @RequirePermissions('media:read')
  findAll(
    @Query('folder_id') folderId?: string,
    @Query('search') search?: string,
    @Query('limit') limit?: string,
  ) {
    return this.mediaService.findAll(folderId, search, limit ? Number(limit) : 100);
  }

  @Get(':id')
  @RequirePermissions('media:read')
  findOne(@Param('id') id: string) {
    return this.mediaService.findOne(id);
  }

  @Post('upload')
  @RequirePermissions('media:upload')
  @UseInterceptors(FileInterceptor('file', { storage }))
  upload(
    @UploadedFile() file: Express.Multer.File,
    @Query('folder_id') folderId: string | undefined,
    @CurrentUser() user: any,
  ) {
    return this.mediaService.upload(file, folderId, user.id);
  }

  @Delete(':id')
  @RequirePermissions('media:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.mediaService.remove(id);
  }

  // ─── Folders ─────────────────────────────────────────────────

  @Get('folders/list')
  @RequirePermissions('media:read')
  findFolders(@Query('parent_id') parentId?: string) {
    return this.mediaService.findFolders(parentId);
  }

  @Post('folders')
  @RequirePermissions('media:upload')
  createFolder(@Body() dto: CreateFolderDto) {
    return this.mediaService.createFolder(dto);
  }

  @Put('folders/:id')
  @RequirePermissions('media:upload')
  updateFolder(@Param('id') id: string, @Body() dto: UpdateFolderDto) {
    return this.mediaService.updateFolder(id, dto);
  }

  @Delete('folders/:id')
  @RequirePermissions('media:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeFolder(@Param('id') id: string) {
    return this.mediaService.removeFolder(id);
  }
}
