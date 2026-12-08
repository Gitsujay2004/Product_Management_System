import { apiClient } from './client';
import type {
  AuthUser,
  Category,
  HealthResponse,
  LoginPayload,
  LoginResponse,
  MetricsResponse,
  Product,
  ProductCreatePayload,
  ProductImage,
  ProductListResponse,
  ProductQueryParams,
  ProductUpdatePayload,
  RegisterPayload,
  RegisterResponse,
  SessionRecord,
  UserRecord,
} from '../types/api';

export const authApi = {
  login: async (payload: LoginPayload) => {
    const { data } = await apiClient.post<LoginResponse>('/auth/login', payload);
    if (typeof data !== 'object' || data === null || !data.access_token || !data.user) {
      throw new Error(
        'Invalid API response. Verify VITE_API_BASE_URL points to your FastAPI backend (/api/v1).'
      );
    }
    return data;
  },
  register: async (payload: RegisterPayload) => {
    const { data } = await apiClient.post<RegisterResponse>('/auth/register', payload);
    if (typeof data !== 'object' || data === null || !data.user) {
      throw new Error(
        'Invalid API response. Verify VITE_API_BASE_URL points to your FastAPI backend (/api/v1).'
      );
    }
    return data;
  },
  me: async () => {
    const { data } = await apiClient.get<AuthUser>('/auth/me');
    if (typeof data !== 'object' || data === null || !data.id) {
      throw new Error('Invalid profile response from API.');
    }
    return data;
  },
  logout: async (refreshToken: string) => {
    const { data } = await apiClient.post<{ message: string }>('/auth/logout', {
      refresh_token: refreshToken,
    });
    return data;
  },
};

export const productsApi = {
  list: async (params: ProductQueryParams = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get<ProductListResponse>('/products/', {
      params: cleanParams,
    });
    return data;
  },
  getById: async (id: string) => {
    const { data } = await apiClient.get<{ message: string; data: Product }>(`/products/${id}`);
    return data.data;
  },
  create: async (payload: ProductCreatePayload) => {
    const { data } = await apiClient.post<{ message: string; data: Product }>('/products/', payload);
    return data.data;
  },
  update: async (id: string, payload: ProductUpdatePayload) => {
    const { data } = await apiClient.put<{ message: string; data: Product }>(
      `/products/${id}`,
      payload
    );
    return data.data;
  },
  remove: async (id: string) => {
    const { data } = await apiClient.delete<{ message: string }>(`/products/${id}`);
    return data;
  },
};

export const categoriesApi = {
  list: async () => {
    const { data } = await apiClient.get<{ message: string; data: Category[] }>('/categories/');
    return data.data;
  },
  create: async (name: string) => {
    const { data } = await apiClient.post<{ message: string; data: Category }>('/categories/', {
      name,
    });
    return data.data;
  },
  update: async (id: string, name: string) => {
    const { data } = await apiClient.put<{ message: string; data: Category }>(
      `/categories/${id}`,
      { name }
    );
    return data.data;
  },
  remove: async (id: string) => {
    const { data } = await apiClient.delete<{ message: string }>(`/categories/${id}`);
    return data;
  },
};

export const productImagesApi = {
  create: async (payload: { product_id: string; url: string; is_primary: boolean }) => {
    const { data } = await apiClient.post<{ message: string; data: ProductImage }>(
      '/product-images/',
      payload
    );
    return data.data;
  },
  update: async (
    id: string,
    payload: { product_id: string; url: string; is_primary: boolean }
  ) => {
    const { data } = await apiClient.put<{ message: string; data: ProductImage }>(
      `/product-images/${id}`,
      payload
    );
    return data.data;
  },
  remove: async (id: string) => {
    const { data } = await apiClient.delete<{ message: string }>(`/product-images/${id}`);
    return data;
  },
};

export const usersApi = {
  list: async () => {
    const { data } = await apiClient.get<{ message: string; data: UserRecord[] }>('/users/');
    return data.data;
  },
  me: async () => {
    const { data } = await apiClient.get<{ message: string; data: UserRecord }>('/users/me');
    return data.data;
  },
  create: async (payload: RegisterPayload) => {
    const { data } = await apiClient.post<{ message: string; data: UserRecord }>('/users/', payload);
    return data.data;
  },
  update: async (id: string, payload: RegisterPayload) => {
    const { data } = await apiClient.put<{ message: string; data: UserRecord }>(
      `/users/${id}`,
      payload
    );
    return data.data;
  },
  toggleStatus: async (id: string, is_active: boolean) => {
    const { data } = await apiClient.patch<{ message: string; data: UserRecord }>(
      `/users/${id}/status`,
      { is_active }
    );
    return data.data;
  },
  remove: async (id: string) => {
    const { data } = await apiClient.delete<{ message: string }>(`/users/${id}`);
    return data;
  },
};

export const sessionsApi = {
  list: async () => {
    const { data } = await apiClient.get<{ message: string; data: SessionRecord[] }>('/sessions/');
    return data.data;
  },
  remove: async (id: string) => {
    const { data } = await apiClient.delete<{ message: string }>(`/sessions/${id}`);
    return data;
  },
};

export const healthApi = {
  health: async () => {
    const { data } = await apiClient.get<HealthResponse>('/health');
    return data;
  },
  readiness: async () => {
    const { data } = await apiClient.get<HealthResponse>('/health/readiness');
    return data;
  },
  metrics: async () => {
    const { data } = await apiClient.get<MetricsResponse>('/health/metrics');
    return data;
  },
};
