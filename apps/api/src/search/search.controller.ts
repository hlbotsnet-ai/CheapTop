import { Controller, Get, Query } from '@nestjs/common';
import { SearchService } from './search.service';

@Controller('api/v1/search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  search(
    @Query('q') q: string = '',
    @Query('type') type: any = 'all',
    @Query('limit') limit?: string,
  ) {
    return this.searchService.search(q, type, limit ? parseInt(limit, 10) : 10);
  }
}
