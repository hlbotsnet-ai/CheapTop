import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { ChatService } from './chat.service';
import { ChatAiService } from './chat-ai.service';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: { origin: '*', credentials: true },
  namespace: '/chat',
})
export class ChatGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;

  private readonly logger = new Logger(ChatGateway.name);
  // socket.id → userId (null for guests)
  private socketUser = new Map<string, string | null>();
  // socket.id → isAdmin
  private socketAdmin = new Map<string, boolean>();
  // typing debounce timers
  private typingTimers = new Map<string, NodeJS.Timeout>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
    private readonly chatService: ChatService,
    private readonly chatAiService: ChatAiService,
  ) {}

  afterInit() {
    this.logger.log('ChatGateway initialized at /chat');
  }

  async handleConnection(socket: Socket) {
    try {
      const token = socket.handshake.auth?.token as string | undefined;
      if (token) {
        const payload = this.jwtService.verify(token, {
          secret: process.env.JWT_SECRET ?? 'fallback_secret',
        });
        const user = await this.prisma.user.findUnique({
          where: { id: payload.sub },
          include: {
            roles: { include: { role: { include: { role_permissions: { include: { permission: true } } } } } },
          },
        });
        if (user && user.is_active) {
          this.socketUser.set(socket.id, user.id);
          const isAdmin = user.roles.some((ur) =>
            ur.role.role_permissions.some(
              (rp) => rp.permission.resource === 'support' && rp.permission.action === 'read',
            ),
          );
          this.socketAdmin.set(socket.id, isAdmin);
          if (isAdmin) {
            socket.join('admin');
            this.logger.log(`Admin connected: ${user.email} (${socket.id})`);
          } else {
            this.logger.log(`User connected: ${user.email} (${socket.id})`);
          }
          return;
        }
      }
      // Guest
      this.socketUser.set(socket.id, null);
      this.socketAdmin.set(socket.id, false);
      this.logger.log(`Guest connected: ${socket.id}`);
    } catch {
      this.socketUser.set(socket.id, null);
      this.socketAdmin.set(socket.id, false);
    }
  }

  handleDisconnect(socket: Socket) {
    this.socketUser.delete(socket.id);
    this.socketAdmin.delete(socket.id);
    this.logger.log(`Disconnected: ${socket.id}`);
  }

  // ─── Events ───────────────────────────────────────────────────

  @SubscribeMessage('join')
  async handleJoin(
    @ConnectedSocket() socket: Socket,
    @MessageBody() data: { conversation_id: string },
  ) {
    const { conversation_id } = data;
    const room = `conversation:${conversation_id}`;
    socket.join(room);

    const isAdmin = this.socketAdmin.get(socket.id) ?? false;
    if (isAdmin) {
      // Notify user that agent is online
      this.server.to(room).emit('agent:online', { conversation_id });
      // Mark messages as read
      await this.chatService.markRead(conversation_id);
      this.server.to(room).emit('message:read', { conversation_id, read_at: new Date() });
    }

    this.logger.log(`Socket ${socket.id} joined room ${room}`);
    return { joined: true };
  }

  @SubscribeMessage('message:send')
  async handleMessage(
    @ConnectedSocket() socket: Socket,
    @MessageBody() data: { conversation_id: string; content: string; attachments?: any[] },
  ) {
    const userId = this.socketUser.get(socket.id) ?? null;
    const isAdmin = this.socketAdmin.get(socket.id) ?? false;
    const senderRole = isAdmin ? 'agent' : 'user';

    const message = await this.chatService.sendMessage(
      data.conversation_id,
      { content: data.content, attachments: data.attachments },
      userId,
      senderRole,
    );

    const room = `conversation:${data.conversation_id}`;
    // Broadcast to others in the room (sender gets real message via ack)
    socket.to(room).emit('message:new', message);

    // If user sent → trigger AI suggestion for agents (non-blocking)
    if (!isAdmin) {
      this.triggerAiSuggestion(data.conversation_id);
    }

    return message;
  }

  @SubscribeMessage('typing:start')
  handleTypingStart(
    @ConnectedSocket() socket: Socket,
    @MessageBody() data: { conversation_id: string },
  ) {
    const isAdmin = this.socketAdmin.get(socket.id) ?? false;
    const key = `${socket.id}:${data.conversation_id}`;

    // Clear existing timer
    const existing = this.typingTimers.get(key);
    if (existing) clearTimeout(existing);

    // Auto-stop after 5s
    const timer = setTimeout(() => {
      this.server
        .to(`conversation:${data.conversation_id}`)
        .emit('typing:stop', { conversation_id: data.conversation_id });
      this.typingTimers.delete(key);
    }, 5000);
    this.typingTimers.set(key, timer);

    socket.to(`conversation:${data.conversation_id}`).emit('typing:start', {
      conversation_id: data.conversation_id,
      sender_role: isAdmin ? 'agent' : 'user',
    });
  }

  @SubscribeMessage('typing:stop')
  handleTypingStop(
    @ConnectedSocket() socket: Socket,
    @MessageBody() data: { conversation_id: string },
  ) {
    const key = `${socket.id}:${data.conversation_id}`;
    const timer = this.typingTimers.get(key);
    if (timer) { clearTimeout(timer); this.typingTimers.delete(key); }

    socket.to(`conversation:${data.conversation_id}`).emit('typing:stop', {
      conversation_id: data.conversation_id,
    });
  }

  @SubscribeMessage('message:read')
  async handleRead(
    @ConnectedSocket() socket: Socket,
    @MessageBody() data: { conversation_id: string },
  ) {
    await this.chatService.markRead(data.conversation_id);
    this.server.to(`conversation:${data.conversation_id}`).emit('message:read', {
      conversation_id: data.conversation_id,
      read_at: new Date(),
    });
  }

  // ─── Helpers (called from service/controller) ─────────────────

  /** Called when a new conversation is created — notify all admins */
  emitNewConversation(conversation: any) {
    this.server.to('admin').emit('conversation:new', conversation);
  }

  /** Called when conversation status changes */
  emitConversationUpdated(conversation: any) {
    this.server.to(`conversation:${conversation.id}`).emit('conversation:updated', {
      id: conversation.id,
      status: conversation.status,
      assigned_to: conversation.assigned_to,
      priority: conversation.priority,
    });
    this.server.to('admin').emit('conversation:updated', {
      id: conversation.id,
      status: conversation.status,
      assigned_to: conversation.assigned_to,
      priority: conversation.priority,
    });
  }

  private async triggerAiSuggestion(conversationId: string) {
    try {
      const messages = await this.prisma.supportMessage.findMany({
        where: { conversation_id: conversationId },
        orderBy: { created_at: 'asc' },
        take: 10,
      });
      const suggestion = await this.chatAiService.suggestReply(messages);
      if (suggestion) {
        this.server.to('admin').emit('ai:suggestion', {
          conversation_id: conversationId,
          suggestion,
        });
      }
    } catch (err) {
      this.logger.warn(`AI suggestion failed: ${err.message}`);
    }
  }
}
