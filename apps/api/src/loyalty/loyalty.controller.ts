import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { LoyaltyService } from './loyalty.service';
import { EarnPointsDto, RedeemPointsDto } from './dto/loyalty.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('api/v1/loyalty')
@UseGuards(JwtAuthGuard)
export class LoyaltyController {
  constructor(private readonly loyaltyService: LoyaltyService) {}

  @Get('balance')
  getBalance(@CurrentUser() user: any) {
    return this.loyaltyService.getBalance(user.id);
  }

  @Get('transactions')
  getTransactions(@CurrentUser() user: any) {
    return this.loyaltyService.getTransactions(user.id);
  }

  @Post('redeem')
  redeem(@CurrentUser() user: any, @Body() dto: RedeemPointsDto) {
    return this.loyaltyService.redeem(user.id, dto);
  }

  // ─── Admin ───────────────────────────────────────────────────

  @Get('balance/:userId')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('loyalty:manage')
  getBalanceAdmin(@Param('userId') userId: string) {
    return this.loyaltyService.getBalance(userId);
  }

  @Get('transactions/:userId')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('loyalty:manage')
  getTransactionsAdmin(@Param('userId') userId: string) {
    return this.loyaltyService.getTransactions(userId);
  }

  @Post('earn')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('loyalty:manage')
  earn(@Body() dto: EarnPointsDto) {
    return this.loyaltyService.earn(dto);
  }
}
