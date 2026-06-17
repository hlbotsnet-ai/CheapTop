import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface TrackEventDto {
  type: string;
  page?: string;
  referrer?: string;
  user_agent?: string;
  ip_address?: string;
  session_id?: string;
  user_id?: string;
  data?: Record<string, any>;
}

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async track(dto: TrackEventDto) {
    await this.prisma.analyticsEvent.create({
      data: {
        type: dto.type,
        page: dto.page,
        referrer: dto.referrer,
        user_agent: dto.user_agent,
        ip_address: dto.ip_address,
        session_id: dto.session_id,
        user_id: dto.user_id,
        data: dto.data as any,
      },
    });
  }

  async getSummary(from?: string, to?: string) {
    const where: any = {};
    if (from || to) {
      where.created_at = {};
      if (from) where.created_at.gte = new Date(from);
      if (to) where.created_at.lte = new Date(to);
    }

    const fromDate = from ? new Date(from) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const toDate = to ? new Date(to) : new Date();

    const [totalEvents, byType, topPages, uniqueSessions, uniquePages, revenue, dailyPageviews] =
      await Promise.all([
        this.prisma.analyticsEvent.count({ where }),
        this.prisma.analyticsEvent.groupBy({
          by: ['type'],
          where,
          _count: { type: true },
          orderBy: { _count: { type: 'desc' } },
        }),
        this.prisma.analyticsEvent.groupBy({
          by: ['page'],
          where: { ...where, type: 'pageview', page: { not: null } },
          _count: { page: true },
          orderBy: { _count: { page: 'desc' } },
          take: 10,
        }),
        this.prisma.analyticsEvent.findMany({
          where: { ...where, session_id: { not: null } },
          select: { session_id: true },
          distinct: ['session_id'],
        }),
        this.prisma.analyticsEvent.findMany({
          where: { ...where, page: { not: null } },
          select: { page: true },
          distinct: ['page'],
        }),
        this.prisma.payment.aggregate({
          where: {
            status: 'success',
            amount_usd: { not: null },
            ...(from || to ? { paid_at: { gte: fromDate, lte: toDate } } : {}),
          },
          _sum: { amount_usd: true },
        }),
        this.prisma.$queryRaw<{ date: string; count: number }[]>`
          SELECT DATE(created_at)::text AS date, COUNT(*)::int AS count
          FROM analytics_events
          WHERE type = 'pageview'
            AND created_at >= ${fromDate}
            AND created_at <= ${toDate}
          GROUP BY DATE(created_at)
          ORDER BY date ASC
        `,
      ]);

    return {
      total_events: totalEvents,
      unique_sessions: uniqueSessions.length,
      unique_pages: uniquePages.length,
      total_revenue: Number(revenue._sum.amount_usd ?? 0),
      events_by_type: byType.map((r) => ({ type: r.type, count: r._count.type })),
      top_pages: topPages.map((r) => ({ page: r.page, count: r._count.page })),
      daily_pageviews: dailyPageviews,
    };
  }

  async getEvents(filters: {
    type?: string;
    page?: string;
    from?: string;
    to?: string;
    limit?: number;
    offset?: number;
  }) {
    const limit = Math.min(filters.limit ?? 50, 500);
    const where: any = {};
    if (filters.type) where.type = filters.type;
    if (filters.page) where.page = filters.page;
    if (filters.from || filters.to) {
      where.created_at = {};
      if (filters.from) where.created_at.gte = new Date(filters.from);
      if (filters.to) where.created_at.lte = new Date(filters.to);
    }

    const [data, total] = await Promise.all([
      this.prisma.analyticsEvent.findMany({
        where,
        orderBy: { created_at: 'desc' },
        take: limit,
        skip: filters.offset ?? 0,
      }),
      this.prisma.analyticsEvent.count({ where }),
    ]);

    return { data, total, limit };
  }
}
