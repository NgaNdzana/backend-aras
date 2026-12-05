export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: {
    code: string;
    details?: any;
  };
  pagination?: PaginationMeta;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  search?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export type RoleCode =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'PRESIDENT'
  | 'SECRETAIRE'
  | 'TRESORIER'
  | 'RESPONSABLE_CELLULE'
  | 'RESPONSABLE_BIBLIOTHEQUE'
  | 'MEMBRE'
  | 'SYMPATHISANT';

export interface UserTokenPayload {
  id_utilisateur: number;
  id_compte_auth: number;
  email: string;
  nom: string;
  prenom: string;
  roles: RoleCode[];
  permissions?: string[];
}
