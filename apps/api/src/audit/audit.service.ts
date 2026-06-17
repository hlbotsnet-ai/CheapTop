import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface LogActionOptions {
  userId?: string;
  userEmail?: string;
  action: string;
  resource: string;
  resourceId?: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(opts: LogActionOptions) {
    await this.prisma.auditLog.create({
      data: {
        user_id: opts.userId,
        user_email: opts.userEmail,
        action: opts.action,
        resource: opts.resource,
        resource_id: opts.resourceId,
        old_values: opts.oldValues as any,
        new_values: opts.newValues as any,
        ip_address: opts.ipAddress,
        user_agent: opts.userAgent,
      },
    });
  }

  async findAll(filters: {
    resource?: string;
    userId?: string;
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
  }) {
    const page = filters.page ?? 1;
    const limit = Math.min(filters.limit ?? 50, 200);
    const skip = (page - 1) * limit;

    const where: any = {};
    if (filters.resource) where.resource = filters.resource;
    if (filters.userId) where.user_id = filters.userId;
    if (filters.from || filters.to) {
      where.created_at = {};
      if (filters.from) where.created_at.gte = new Date(filters.from);
      if (filters.to) where.created_at.lte = new Date(filters.to);
    }

    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return { data, total, page, limit };
  }
}
