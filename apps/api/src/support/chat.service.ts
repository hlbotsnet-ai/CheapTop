import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateConversationDto, UpdateConversationDto, SendMessageDto } from './dto/support.dto';
import { CreateSupportOrderDto } from './dto/order.dto';

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Conversations ────────────────────────────────────────────

  async createConversation(dto: CreateConversationDto, userId?: string) {
    const data: any = {
      subject: dto.subject ?? (dto.game_name ? `Top Up — ${dto.game_name}` : undefined),
      game_slug: dto.game_slug,
      game_name: dto.game_name,
    };
    if (userId) data.user_id = userId;

    const conversation = await this.prisma.supportConversation.create({
      data,
      include: { user: { select: { id: true, full_name: true, email: true, avatar_url: true } } },
    });

    const greeting = dto.game_name
      ? `Hi! You're asking about **${dto.game_name}**. A support agent will assist you shortly.`
      : 'Hi! A support agent will assist you shortly. Thank you for contacting CheapTop!';

    await this.prisma.supportMessage.create({
      data: {
        conversation_id: conversation.id,
        sender_role: 'system',
        content: greeting,
      },
    });

    return this.findConversation(conversation.id);
  }

  async findAllConversations(options: {
    status?: string;
    assigned_to?: string;
    priority?: string;
    page?: number;
    limit?: number;
  } = {}) {
    const { status, assigned_to, priority, page = 1, limit = 20 } = options;
    const where: any = {};
    if (status) where.status = status;
    if (assigned_to) where.assigned_to = assigned_to;
    if (priority) where.priority = priority;

    const [data, total] = await Promise.all([
      this.prisma.supportConversation.findMany({
        where,
        include: {
          user: { select: { id: true, full_name: true, email: true, avatar_url: true } },
          messages: {
            orderBy: { created_at: 'desc' },
            take: 1,
          },
        },
        orderBy: { last_message_at: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.supportConversation.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async findMyConversations(userId: string) {
    return this.prisma.supportConversation.findMany({
      where: { user_id: userId },
      include: {
        messages: {
          orderBy: { created_at: 'desc' },
          take: 1,
        },
      },
      orderBy: { last_message_at: 'desc' },
    });
  }

  async findConversation(id: string, requesterId?: string, isAdmin = false) {
    const conv = await this.prisma.supportConversation.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, full_name: true, email: true, avatar_url: true, created_at: true } },
        messages: { orderBy: { created_at: 'asc' } },
      },
    });
    if (!conv) throw new NotFoundException('Conversation not found');
    // Only block if requester is identified AND doesn't own the conversation
    if (!isAdmin && requesterId && conv.user_id && conv.user_id !== requesterId) {
      throw new ForbiddenException();
    }
    return conv;
  }

  async updateConversation(id: string, dto: UpdateConversationDto) {
    const conv = await this.prisma.supportConversation.findUnique({ where: { id } });
    if (!conv) throw new NotFoundException('Conversation not found');
    return this.prisma.supportConversation.update({ where: { id }, data: dto });
  }

  // ─── Messages ─────────────────────────────────────────────────

  async getMessages(conversationId: string, page = 1, limit = 50) {
    const conv = await this.prisma.supportConversation.findUnique({ where: { id: conversationId } });
    if (!conv) throw new NotFoundException('Conversation not found');

    const [data, total] = await Promise.all([
      this.prisma.supportMessage.findMany({
        where: { conversation_id: conversationId },
        orderBy: { created_at: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.supportMessage.count({ where: { conversation_id: conversationId } }),
    ]);

    return { data, total, page, limit };
  }

  async sendMessage(
    conversationId: string,
    dto: SendMessageDto,
    senderId: string | null,
    senderRole: 'user' | 'agent' | 'system' | 'ai',
  ) {
    const conv = await this.prisma.supportConversation.findUnique({ where: { id: conversationId } });
    if (!conv) throw new NotFoundException('Conversation not found');

    const [message] = await Promise.all([
      this.prisma.supportMessage.create({
        data: {
          conversation_id: conversationId,
          sender_id: senderId,
          sender_role: senderRole,
          content: dto.content ?? '',
          attachments: dto.attachments as any,
        },
      }),
      this.prisma.supportConversation.update({
        where: { id: conversationId },
        data: { last_message_at: new Date() },
      }),
    ]);

    return message;
  }

  async markRead(conversationId: string) {
    await this.prisma.supportMessage.updateMany({
      where: { conversation_id: conversationId, is_read: false },
      data: { is_read: true, read_at: new Date() },
    });
  }

  // ─── Stats ────────────────────────────────────────────────────

  async getStats() {
    const [open, pending, resolved, closed, unread] = await Promise.all([
      this.prisma.supportConversation.count({ where: { status: 'open' } }),
      this.prisma.supportConversation.count({ where: { status: 'pending' } }),
      this.prisma.supportConversation.count({ where: { status: 'resolved' } }),
      this.prisma.supportConversation.count({ where: { status: 'closed' } }),
      this.prisma.supportMessage.count({ where: { is_read: false, sender_role: 'user' } }),
    ]);
    return { open, pending, resolved, closed, unread };
  }

  // ─── Support Orders ───────────────────────────────────────────

  async createSupportOrder(conversationId: string, dto: CreateSupportOrderDto, agentId: string) {
    const conv = await this.prisma.supportConversation.findUnique({ where: { id: conversationId } });
    if (!conv) throw new NotFoundException('Conversation not found');

    const order = await this.prisma.order.create({
      data: {
        user_id: conv.user_id,
        conversation_id: conversationId,
        status: 'pending',
        subtotal: dto.amount_usd,
        total: dto.amount_usd,
        notes: dto.notes,
        items: {
          create: dto.items.map(item => ({
            name: item.name,
            quantity: item.quantity,
            unit_price: item.unit_price,
            total: item.quantity * item.unit_price,
          })),
        },
        payment: {
          create: {
            provider: dto.payment_method,
            amount: dto.amount_usd,
            currency: 'USD',
            amount_usd: dto.amount_usd,
            qr_image_url: dto.qr_image_url,
            crypto_address: dto.crypto_address,
            status: 'pending',
          },
        },
      },
      include: { items: true, payment: true },
    });

    // Send system message to chat
    await this.prisma.supportMessage.create({
      data: {
        conversation_id: conversationId,
        sender_id: agentId,
        sender_role: 'system',
        content: `Order #${order.id.slice(0, 8)} created. Total: $${dto.amount_usd}`,
        attachments: [
          {
            type: 'order',
            order_id: order.id,
            payment_method: dto.payment_method,
            qr_image_url: dto.qr_image_url,
            crypto_address: dto.crypto_address,
          },
        ] as any,
      },
    });

    return order;
  }

  async uploadPaymentProof(orderId: string, proofUrl: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { payment: true },
    });
    if (!order) throw new NotFoundException('Order not found');

    return this.prisma.payment.update({
      where: { order_id: orderId },
      data: { payment_proof_url: proofUrl },
    });
  }

  async notifyUserProof(orderId: string, userId: string, proofUrl: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order?.conversation_id) return;

    await this.prisma.supportMessage.create({
      data: {
        conversation_id: order.conversation_id,
        sender_id: userId,
        sender_role: 'user',
        content: `Payment proof submitted for Order #${orderId.slice(0, 8)}`,
        attachments: [{ url: proofUrl, type: 'image/jpeg', name: 'payment-proof.jpg' }] as any,
      },
    });
  }

  async completeOrder(orderId: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException('Order not found');

    const [updatedOrder] = await Promise.all([
      this.prisma.order.update({
        where: { id: orderId },
        data: { status: 'completed' },
        include: { items: true, payment: true },
      }),
      this.prisma.payment.update({
        where: { order_id: orderId },
        data: { status: 'success', paid_at: new Date() },
      }),
    ]);

    // Send completion message to chat
    if (order.conversation_id) {
      await this.prisma.supportMessage.create({
        data: {
          conversation_id: order.conversation_id,
          sender_role: 'system',
          content: `✅ Order #${order.id.slice(0, 8)} completed successfully!`,
        },
      });
    }

    return updatedOrder;
  }
}
