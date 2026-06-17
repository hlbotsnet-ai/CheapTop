import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateOrderDto,
  UpdateOrderStatusDto,
  InitiatePaymentDto,
  PaymentWebhookDto,
} from './dto/order.dto';
import { PaymentUrlService } from './payment-url.service';
import { MailService } from '../mail/mail.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly paymentUrl: PaymentUrlService,
    private readonly mail: MailService,
    private readonly audit: AuditService,
  ) {}

  // ─── Cart ────────────────────────────────────────────────────

  async getCart(userId: string) {
    let cart = await this.prisma.cart.findFirst({ where: { user_id: userId } });
    if (!cart) {
      cart = await this.prisma.cart.create({ data: { user_id: userId } });
    }
    return this.prisma.cart.findUnique({
      where: { id: cart.id },
      include: { items: true },
    });
  }

  async addToCart(userId: string, name: string, quantity = 1) {
    let cart = await this.prisma.cart.findFirst({ where: { user_id: userId } });
    if (!cart) cart = await this.prisma.cart.create({ data: { user_id: userId } });

    const existing = await this.prisma.cartItem.findFirst({ where: { cart_id: cart.id, name } });
    if (existing) {
      return this.prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + quantity },
      });
    }
    return this.prisma.cartItem.create({ data: { cart_id: cart.id, name, quantity } });
  }

  async removeFromCart(userId: string, itemId: string) {
    const cart = await this.prisma.cart.findFirst({ where: { user_id: userId } });
    if (!cart) throw new NotFoundException('Cart not found');

    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cart_id: cart.id },
    });
    if (!item) throw new NotFoundException('Cart item not found');

    await this.prisma.cartItem.delete({ where: { id: itemId } });
  }

  async clearCart(userId: string) {
    const cart = await this.prisma.cart.findFirst({ where: { user_id: userId } });
    if (cart) {
      await this.prisma.cartItem.deleteMany({ where: { cart_id: cart.id } });
    }
  }

  // ─── Orders ──────────────────────────────────────────────────

  async findAll(userId?: string, status?: string, source?: string, limit = 50) {
    const where: any = {};
    if (userId) where.user_id = userId;
    if (status) where.status = status;
    if (source === 'support') where.conversation_id = { not: null };
    if (source === 'web') where.conversation_id = null;
    const [data, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: { items: true, payment: true },
        orderBy: { created_at: 'desc' },
        take: limit,
      }),
      this.prisma.order.count({ where }),
    ]);
    return { data, total };
  }

  async findOne(id: string, userId?: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: { items: true, payment: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (userId && order.user_id !== userId) throw new ForbiddenException();
    return order;
  }

  async create(dto: CreateOrderDto, userId: string) {
    const lineItems = dto.items.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      unit_price: 0,
      total: 0,
    }));

    const subtotal = 0;
    let discountAmount = 0;

    if (dto.coupon_code) {
      const now = new Date();
      const coupon = await this.prisma.coupon.findUnique({ where: { code: dto.coupon_code } });
      if (
        !coupon ||
        !coupon.is_active ||
        (coupon.starts_at && coupon.starts_at > now) ||
        (coupon.expires_at && coupon.expires_at < now) ||
        (coupon.usage_limit !== null && coupon.usage_count >= coupon.usage_limit)
      ) {
        throw new BadRequestException('Invalid or expired coupon');
      }

      if (coupon.type === 'percent') {
        discountAmount = (subtotal * Number(coupon.value)) / 100;
      } else {
        discountAmount = Math.min(Number(coupon.value), subtotal);
      }

      await this.prisma.coupon.update({
        where: { id: coupon.id },
        data: { usage_count: { increment: 1 } },
      });
    }

    const total = subtotal - discountAmount;

    const order = await this.prisma.order.create({
      data: {
        user_id: userId,
        subtotal,
        discount_amount: discountAmount,
        total,
        coupon_code: dto.coupon_code,
        notes: dto.notes,
        items: { create: lineItems },
      },
      include: { items: true, payment: true },
    });

    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { email: true, full_name: true } });
    if (user) {
      this.mail.sendOrderConfirmation({
        to:      user.email,
        name:    user.full_name ?? 'Khách hàng',
        orderId: order.id,
        total:   Number(order.total),
        items:   order.items.map((i) => ({
          name:     i.name,
          quantity: i.quantity,
          total:    Number(i.total),
        })),
      }).catch(() => {});
    }

    return order;
  }

  async updateStatus(id: string, dto: UpdateOrderStatusDto) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Order not found');
    return this.prisma.order.update({
      where: { id },
      data: { status: dto.status },
      include: { items: true, payment: true },
    });
  }

  async deleteOrder(id: string, actor?: { id: string; email: string }) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: { items: true, payment: true },
    });
    if (!order) throw new NotFoundException('Order not found');

    await this.audit.log({
      userId: actor?.id,
      userEmail: actor?.email,
      action: 'DELETE',
      resource: 'order',
      resourceId: id,
      oldValues: {
        id: order.id,
        status: order.status,
        total: String(order.total),
        user_id: order.user_id,
        conversation_id: order.conversation_id,
        items: order.items.map((i) => ({
          id: i.id,
          name: i.name,
          quantity: i.quantity,
          unit_price: String(i.unit_price),
          total: String(i.total),
        })),
        payment: order.payment ? {
          id: (order.payment as any).id,
          status: (order.payment as any).status,
          provider: (order.payment as any).provider,
          amount: String((order.payment as any).amount ?? ''),
          amount_usd: String((order.payment as any).amount_usd ?? ''),
        } : null,
      },
    });

    await this.prisma.orderItem.deleteMany({ where: { order_id: id } });
    await this.prisma.payment.deleteMany({ where: { order_id: id } });
    await this.prisma.order.delete({ where: { id } });
  }

  // ─── Payments ────────────────────────────────────────────────

  async initiatePayment(dto: InitiatePaymentDto, userId: string) {
    const order = await this.prisma.order.findUnique({ where: { id: dto.order_id } });
    if (!order) throw new NotFoundException('Order not found');
    if (order.user_id !== userId) throw new ForbiddenException();
    if (order.status !== 'pending') {
      throw new BadRequestException('Order is not in pending status');
    }

    const existing = await this.prisma.payment.findUnique({ where: { order_id: dto.order_id } });
    if (existing) throw new BadRequestException('Payment already initiated');

    const payment = await this.prisma.payment.create({
      data: {
        order_id: dto.order_id,
        provider: dto.provider,
        amount: order.total,
        currency: 'VND',
        status: 'pending',
      },
    });

    const amount    = Number(order.total);
    const orderInfo = `Thanh toan don hang ${dto.order_id}`;
    let   paymentUrl: string;

    if (dto.provider === 'vnpay') {
      paymentUrl = this.paymentUrl.buildVnpayUrl(dto.order_id, amount, orderInfo);
    } else if (dto.provider === 'momo') {
      paymentUrl = await this.paymentUrl.buildMomoUrl(dto.order_id, amount, orderInfo);
    } else {
      paymentUrl = `${process.env.WEB_URL ?? 'http://localhost:3000'}/payment/stripe?order_id=${dto.order_id}`;
    }

    return { payment, payment_url: paymentUrl };
  }

  async handleWebhook(dto: PaymentWebhookDto) {
    const payment = await this.prisma.payment.findFirst({
      where: { provider_order_id: dto.provider_order_id, provider: dto.provider },
    });
    if (!payment) throw new NotFoundException('Payment record not found');

    const updatedPayment = await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: dto.status,
        raw_response: dto.raw_response as any,
        paid_at: dto.status === 'success' ? new Date() : undefined,
      },
    });

    if (dto.status === 'success') {
      await this.prisma.order.update({
        where: { id: payment.order_id },
        data: { status: 'paid' },
      });

      const paidOrder = await this.prisma.order.findUnique({
        where: { id: payment.order_id },
        include: { items: true, user: { select: { email: true, full_name: true } } },
      });
      if (paidOrder?.user) {
        this.mail.sendOrderConfirmation({
          to:      paidOrder.user.email,
          name:    paidOrder.user.full_name ?? 'Khách hàng',
          orderId: paidOrder.id,
          total:   Number(paidOrder.total),
          items:   paidOrder.items.map((i) => ({
            name:     i.name,
            quantity: i.quantity,
            total:    Number(i.total),
          })),
        }).catch(() => {});
      }
    } else if (dto.status === 'failed') {
      await this.prisma.order.update({
        where: { id: payment.order_id },
        data: { status: 'cancelled' },
      });
    }

    return updatedPayment;
  }
}
