export interface Category {
  id: number;
  name: string;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  description: string | null;
  categoryId: number;
  category: Category;
  weight: number;
  width: number;
  length: number;
  height: number;
  image: string | null;
  price: number;
  isActive: boolean;
  stock: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductPayload {
  sku: string;
  name: string;
  description?: string;
  categoryId: number;
  weight?: number;
  width?: number;
  length?: number;
  height?: number;
  image?: string;
  price: number;
  isActive?: boolean;
  stock?: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ProductListParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: number;
  isActive?: string;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export type UserRole = 'admin' | 'staff';

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiError {
  success: false;
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
}
