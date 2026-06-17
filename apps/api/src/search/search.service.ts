import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type SearchType = 'games' | 'pages' | 'all';

@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  async search(query: string, type: SearchType = 'all', limit = 10) {
    const q = query.trim();
    if (!q) return { query, results: {} };

    const safeLimit = Math.min(limit, 50);

    const [games, pages] = await Promise.all([
      type === 'all' || type === 'games'
        ? this.prisma.game.findMany({
            where: {
              deleted_at: null,
              is_active: true,
              OR: [
                { name: { contains: q, mode: 'insensitive' } },
                { description: { contains: q, mode: 'insensitive' } },
                { publisher: { contains: q, mode: 'insensitive' } },
              ],
            },
            include: { category: true },
            take: safeLimit,
          })
        : Promise.resolve([]),

      type === 'all' || type === 'pages'
        ? this.prisma.page.findMany({
            where: {
              deleted_at: null,
              status: 'published',
              OR: [
                { title: { contains: q, mode: 'insensitive' } },
                { meta_title: { contains: q, mode: 'insensitive' } },
                { meta_desc: { contains: q, mode: 'insensitive' } },
              ],
            },
            take: safeLimit,
          })
        : Promise.resolve([]),
    ]);

    const results: Record<string, any[]> = {};
    if (type === 'all' || type === 'games') results.games = games;
    if (type === 'all' || type === 'pages') results.pages = pages;

    return {
      query,
      results,
      total: (results.games?.length ?? 0) + (results.pages?.length ?? 0),
    };
  }
}
