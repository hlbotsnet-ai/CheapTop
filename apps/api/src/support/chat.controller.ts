import {
  Controller, Get, Post, Patch, Body, Param, Query,
  UseGuards, Request, HttpCode, HttpStatus, ParseIntPipe, DefaultValuePipe,
  UseInterceptors, UploadedFile, BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { randomUUID } from 'crypto';
import { ChatService } from './chat.service';
import { ChatGateway } from './chat.gateway';
import { CreateConversationDto, UpdateConversationDto, SendMessageDto } from './dto/support.dto';
import { CreateSupportOrderDto, UploadPaymentProofDto } from './dto/order.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

const supportUploadStorage = diskStorage({
  destination: process.env.UPLOAD_DIR ?? 'uploads',
  filename: (_req, file, cb) => {
    cb(null, `support-${randomUUID()}${extname(file.originalname)}`);
  },
});

@Controller('api/v1/support')
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly gateway: ChatGateway,
  ) {}

  // ─── Public/User endpoints ────────────────────────────────────

  /** Tạo conversation — yêu cầu đăng nhập */
  @Post('conversations')
  @UseGuards(JwtAuthGuard)
  async createConversation(@Body() dto: CreateConversationDto, @CurrentUser() user: any) {
    const conv = await this.chatService.createConversation(dto, user.id);
    this.gateway.emitNewConversation(conv);
    return conv;
  }

  /** Conversations của user hiện tại */
  @Get('conversations/me')
  @UseGuards(JwtAuthGuard)
  findMyConversations(@CurrentUser() user: any) {
    return this.chatService.findMyConversations(user.id);
  }

  /** Chi tiết conversation — guest dùng conv_id từ localStorage */
  @Get('conversations/:id')
  findConversation(@Param('id') id: string, @Request() req: any) {
    const userId = req.user?.id ?? undefined;
    return this.chatService.findConversation(id, userId, false);
  }

  /** Messages trong conversation — không cần auth, guest truy cập bằng conv_id */
  @Get('conversations/:id/messages')
  getMessages(
    @Param('id') id: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
  ) {
    return this.chatService.getMessages(id, page, limit);
  }

  /** Gửi message — yêu cầu đăng nhập */
  @Post('conversations/:id/messages')
  @UseGuards(JwtAuthGuard)
  sendMessage(
    @Param('id') id: string,
    @Body() dto: SendMessageDto,
    @CurrentUser() user: any,
  ) {
    return this.chatService.sendMessage(id, dto, user.id, 'user');
  }

  /** Upload image for support chat — authenticated users only, max 5 MB, images only */
  @Post('upload')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file', {
    storage: supportUploadStorage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (!file.mimetype.startsWith('image/')) {
        return cb(new BadRequestException('Only image files are allowed'), false);
      }
      cb(null, true);
    },
  }))
  uploadSupportImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('No file provided');
    return {
      url: `/uploads/${file.filename}`,
      name: file.originalname,
      size: file.size,
      type: file.mimetype,
    };
  }

  // ─── Admin endpoints ──────────────────────────────────────────

  /** Tất cả conversations */
  @Get('admin/conversations')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('support:read')
  findAll(
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('assigned_to') assigned_to?: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page = 1,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit = 20,
  ) {
    return this.chatService.findAllConversations({ status, priority, assigned_to, page, limit });
  }

  /** Admin xem chi tiết */
  @Get('admin/conversations/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('support:read')
  findOneAdmin(@Param('id') id: string) {
    return this.chatService.findConversation(id, undefined, true);
  }

  /** Admin đổi status/priority/assignee */
  @Patch('admin/conversations/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('support:update')
  async updateConversation(@Param('id') id: string, @Body() dto: UpdateConversationDto) {
    const updated = await this.chatService.updateConversation(id, dto);
    this.gateway.emitConversationUpdated(updated);
    return updated;
  }

  /** Admin gửi message */
  @Post('admin/conversations/:id/messages')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('support:update')
  async sendAdminMessage(
    @Param('id') id: string,
    @Body() dto: SendMessageDto,
    @CurrentUser() user: any,
  ) {
    const message = await this.chatService.sendMessage(id, dto, user.id, 'agent');
    this.gateway.server.to(`conversation:${id}`).emit('message:new', message);
    return message;
  }

  /** Admin đánh dấu đã đọc */
  @Patch('admin/conversations/:id/read')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('support:update')
  @HttpCode(HttpStatus.NO_CONTENT)
  markRead(@Param('id') id: string) {
    return this.chatService.markRead(id);
  }

  /** Stats cho dashboard */
  @Get('admin/stats')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('support:read')
  getStats() {
    return this.chatService.getStats();
  }

  // ─── User: order proof upload ─────────────────────────────────

  /** User upload ảnh chứng minh đã thanh toán */
  @Post('orders/:orderId/user-proof')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file', {
    storage: supportUploadStorage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (!file.mimetype.startsWith('image/')) {
        return cb(new BadRequestException('Only image files are allowed'), false);
      }
      cb(null, true);
    },
  }))
  async uploadUserProof(
    @Param('orderId') orderId: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: any,
  ) {
    if (!file) throw new BadRequestException('No file provided');
    const proofUrl = `/uploads/${file.filename}`;
    await this.chatService.uploadPaymentProof(orderId, proofUrl);
    await this.chatService.notifyUserProof(orderId, user.id, proofUrl);
    return { url: proofUrl };
  }

  // ─── Support Orders ───────────────────────────────────────────

  /** Admin tạo đơn hàng từ conversation */
  @Post('admin/conversations/:id/orders')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('support:update')
  async createOrder(
    @Param('id') conversationId: string,
    @Body() dto: CreateSupportOrderDto,
    @CurrentUser() user: any,
  ) {
    return this.chatService.createSupportOrder(conversationId, dto, user.id);
  }

  /** Admin upload ảnh chứng minh thanh toán */
  @Post('admin/orders/:orderId/proof')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('support:update')
  async uploadPaymentProof(
    @Param('orderId') orderId: string,
    @Body() dto: UploadPaymentProofDto,
  ) {
    return this.chatService.uploadPaymentProof(orderId, dto.proof_url);
  }

  /** Admin đánh dấu đơn hàng hoàn tất */
  @Patch('admin/orders/:orderId/complete')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('support:update')
  async completeOrder(@Param('orderId') orderId: string) {
    return this.chatService.completeOrder(orderId);
  }
}
