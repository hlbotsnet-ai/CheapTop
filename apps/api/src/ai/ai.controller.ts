import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { AiService } from './ai.service';
import { GenerateContentDto, TranslateDto, ChatDto } from './dto/ai.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';

@Controller('api/v1/ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  // Requires auth + permission to prevent abuse
  @Post('generate-content')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('posts:create')
  generateContent(@Body() dto: GenerateContentDto) {
    return this.aiService.generateContent(dto);
  }

  @Post('translate')
  @UseGuards(JwtAuthGuard)
  translate(@Body() dto: TranslateDto) {
    return this.aiService.translate(dto);
  }

  // Public chatbot — rate limiting handled at nginx/gateway level
  @Post('chat')
  chat(@Body() dto: ChatDto) {
    return this.aiService.chat(dto);
  }
}
