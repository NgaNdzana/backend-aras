import { Response } from 'express';
import { ApiResponse, PaginationMeta } from '../types/api.types';

export class AppResponse {
  static success<T>(
    res: Response,
    data?: T,
    message: string = 'Opération réussie.',
    statusCode: number = 200,
    pagination?: PaginationMeta
  ): Response {
    const payload: ApiResponse<T> = {
      success: true,
      message,
      ...(data !== undefined && { data }),
      ...(pagination && { pagination })
    };
    return res.status(statusCode).json(payload);
  }

  static created<T>(res: Response, data?: T, message: string = 'Ressource créée avec succès.'): Response {
    return this.success(res, data, message, 201);
  }

  static noContent(res: Response): Response {
    return res.status(204).send();
  }

  static paginated<T>(
    res: Response,
    items: T[],
    total: number,
    page: number,
    limit: number,
    message: string = 'Données récupérées avec succès.'
  ): Response {
    const totalPages = Math.ceil(total / limit) || 1;
    const pagination: PaginationMeta = {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1
    };
    return this.success(res, items, message, 200, pagination);
  }

  static error(
    res: Response,
    message: string = 'Une erreur est survenue.',
    statusCode: number = 500,
    code: string = 'INTERNAL_ERROR',
    details?: any
  ): Response {
    const payload: ApiResponse = {
      success: false,
      message,
      error: {
        code,
        ...(details !== undefined && { details })
      }
    };
    return res.status(statusCode).json(payload);
  }

  static unauthorized(res: Response, message: string = 'Authentification requise.'): Response {
    return this.error(res, message, 401, 'UNAUTHORIZED');
  }

  static forbidden(res: Response, message: string = 'Accès interdit.'): Response {
    return this.error(res, message, 403, 'FORBIDDEN');
  }

  static notFound(res: Response, message: string = 'Ressource introuvable.'): Response {
    return this.error(res, message, 404, 'NOT_FOUND');
  }
}

// Alias pour compatibilité
export const ResponseUtils = AppResponse;
