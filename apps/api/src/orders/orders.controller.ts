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
import { OrdersService } from './orders.service';
import {
  AddCartItemDto,
  CreateOrderDto,
  UpdateOrderStatusDto,
  InitiatePaymentDto,
  PaymentWebhookDto,
} from './dto/order.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { WebhookSignatureGuard } from './guards/webhook-signature.guard';

@Controller('api/v1')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  // ─── Cart ────────────────────────────────────────────────────

  @Get('cart')
  @UseGuards(JwtAuthGuard)
  getCart(@CurrentUser() user: any) {
    return this.ordersService.getCart(user.id);
  }

  @Post('cart/items')
  @UseGuards(JwtAuthGuard)
  addToCart(@CurrentUser() user: any, @Body() dto: AddCartItemDto) {
    return this.ordersService.addToCart(user.id, dto.name, dto.quantity ?? 1);
  }

  @Delete('cart/items/:itemId')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  removeFromCart(@CurrentUser() user: any, @Param('itemId') itemId: string) {
    return this.ordersService.removeFromCart(user.id, itemId);
  }

  @Delete('cart')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  clearCart(@CurrentUser() user: any) {
    return this.ordersService.clearCart(user.id);
  }

  // ─── Orders ──────────────────────────────────────────────────

  // Admin: all orders
  @Get('orders')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('orders:read')
  findAll(
    @Query('status') status?: string,
    @Query('source') source?: string,
    @Query('limit') limit?: string,
  ) {
    return this.ordersService.findAll(undefined, status, source, limit ? Number(limit) : 50);
  }

  @Get('orders/mine')
  @UseGuards(JwtAuthGuard)
  findMine(@CurrentUser() user: any) {
    return this.ordersService.findAll(user.id);
  }

  @Get('orders/:id')
  @UseGuards(JwtAuthGuard)
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.ordersService.findOne(id, user.id);
  }

  @Post('orders')
  @UseGuards(JwtAuthGuard)
  create(@Body() dto: CreateOrderDto, @CurrentUser() user: any) {
    return this.ordersService.create(dto, user.id);
  }

  @Put('orders/:id/status')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('orders:update')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateOrderStatusDto) {
    return this.ordersService.updateStatus(id, dto);
  }

  @Delete('orders/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('orders:update')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteOrder(@Param('id') id: string, @CurrentUser() user: any) {
    return this.ordersService.deleteOrder(id, { id: user.id, email: user.email });
  }

  // ─── Payments ────────────────────────────────────────────────

  @Post('payments/initiate')
  @UseGuards(JwtAuthGuard)
  initiatePayment(@Body() dto: InitiatePaymentDto, @CurrentUser() user: any) {
    return this.ordersService.initiatePayment(dto, user.id);
  }

  @Post('payments/webhook')
  @UseGuards(WebhookSignatureGuard)
  @HttpCode(HttpStatus.OK)
  handleWebhook(@Body() dto: PaymentWebhookDto) {
    return this.ordersService.handleWebhook(dto);
  }
}
