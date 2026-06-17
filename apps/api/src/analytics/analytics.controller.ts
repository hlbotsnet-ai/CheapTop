import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';

@Controller('api/v1/analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  // Public: track event (no auth required — call from frontend)
  @Post('event')
  @HttpCode(HttpStatus.NO_CONTENT)
  track(@Body() body: any, @Req() req: Request) {
    return this.analyticsService.track({
      type: body.type ?? 'pageview',
      page: body.page,
      referrer: body.referrer ?? req.headers['referer'],
      user_agent: req.headers['user-agent'],
      ip_address: (req.headers['x-forwarded-for'] as string)?.split(',')[0] ?? req.ip,
      session_id: body.session_id,
      user_id: body.user_id,
      data: body.data,
    });
  }

  @Get('summary')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('analytics:read')
  getSummary(@Query('from') from?: string, @Query('to') to?: string) {
    return this.analyticsService.getSummary(from, to);
  }

  @Get('events')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('analytics:read')
  getEvents(
    @Query('type') type?: string,
    @Query('page') page?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.analyticsService.getEvents({
      type,
      page,
      from,
      to,
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
    });
  }
}
