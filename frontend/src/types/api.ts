export type UserRole = 'admin' | 'user';

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  is_active: boolean;
}

export interface UserRecord extends AuthUser {
  created_at?: string;
  updated_at?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}

export interface LoginResponse {
  message: string;
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: AuthUser;
}

export interface RegisterResponse {
  message: string;
  user: AuthUser;
}

export interface Category {
  id: string;
  name: string;
  created_at?: string;
  updated_at?: string;
}

export interface ProductImage {
  id: string;
  product_id?: string;
  url: string;
  is_primary: boolean;
}

export interface Product {
  id: string;
  name: string;
  price: string;
  stock: number;
  status: string;
  description: string | null;
  sku: string;
  category_id: string;
  created_at: string;
  updated_at: string;
  images: ProductImage[];
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
  has_next: boolean;
  has_previous: boolean;
}

export interface ProductListResponse {
  message: string;
  pagination: Pagination;
  search: string | null;
  category_id: string | null;
  status: string | null;
  min_price: string | null;
  max_price: string | null;
  sort_by: string;
  sort_order: string;
  data: Product[];
}

export interface ProductQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  category_id?: string;
  status?: string;
  min_price?: string;
  max_price?: string;
  sort_by?: 'name' | 'price' | 'stock' | 'created_at';
  sort_order?: 'asc' | 'desc';
}

export interface ProductCreatePayload {
  name: string;
  price: number;
  stock: number;
  status: string;
  description: string;
  sku: string;
  category_id: string;
  images: { url: string; is_primary: boolean }[];
}

export interface ProductUpdatePayload {
  name: string;
  price: number;
  stock: number;
  status: string;
  description: string;
  sku: string;
  category_id: string;
}

export interface SessionRecord {
  id: string;
  user_id: string;
  token_preview: string;
  expires_at: string;
  created_at?: string;
}

export interface HealthResponse {
  status: string;
  database?: string;
}

export interface MetricsResponse {
  total_requests: number;
  total_client_errors: number;
  total_server_errors: number;
  average_response_time_ms: number;
  status_codes: Record<string, number>;
}
