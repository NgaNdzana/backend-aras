import { PaginationMeta, PaginationParams } from '../types/api.types';

export class PaginationUtils {
  static extractParams(query: any): Required<Omit<PaginationParams, 'search'>> & { search?: string } {
    const page = Math.max(1, parseInt(query.page as string, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(query.limit as string, 10) || 20));
    const sortBy = typeof query.sortBy === 'string' ? query.sortBy : 'id';
    const sortOrder = (query.sortOrder as string)?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    const search = typeof query.search === 'string' ? query.search.trim() : undefined;

    return { page, limit, sortBy, sortOrder, search };
  }

  static getOffset(page: number, limit: number): number {
    return (page - 1) * limit;
  }

  static buildMeta(total: number, page: number, limit: number): PaginationMeta {
    const totalPages = Math.ceil(total / limit) || 1;
    return {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1
    };
  }
}
