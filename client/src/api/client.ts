import type {
  AuthResponse,
  AuthStatusResponse,
  CategoryDto,
  MonthlySummaryDto,
  PaymentMethodDto,
  PaymentMethodType,
  TransactionDto,
  TransactionType,
  UpsertTransactionRequest,
  UserDto,
} from './types';

const TOKEN_KEY = 'my_ledger_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(init?.headers);
  if (!headers.has('Content-Type') && init?.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(url, { ...init, headers });

  if (!res.ok) {
    if (res.status === 401) {
      setStoredToken(null);
    }
    let message = `요청 실패 (${res.status})`;
    try {
      const body = (await res.json()) as { message?: string };
      if (body.message) message = body.message;
    } catch {
      // ignore non-json error bodies
    }
    throw new ApiError(res.status, message);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export const api = {
  auth: {
    status: () => request<AuthStatusResponse>('/api/auth/status'),
    me: () => request<UserDto>('/api/auth/me'),
    login: (username: string, password: string) =>
      request<AuthResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      }),
    register: (username: string, password: string, displayName: string) =>
      request<AuthResponse>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ username, password, displayName }),
      }),
  },

  categories: {
    list: () => request<CategoryDto[]>('/api/categories'),
    create: (payload: { name: string; type: TransactionType; color: string; icon: string }) =>
      request<CategoryDto>('/api/categories', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    remove: (id: number) =>
      request<void>(`/api/categories/${id}`, { method: 'DELETE' }),
  },

  paymentMethods: {
    list: () => request<PaymentMethodDto[]>('/api/payment-methods'),
    create: (payload: { name: string; type: PaymentMethodType }) =>
      request<PaymentMethodDto>('/api/payment-methods', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    remove: (id: number) =>
      request<void>(`/api/payment-methods/${id}`, { method: 'DELETE' }),
  },

  transactions: {
    list: (year: number, month: number) =>
      request<TransactionDto[]>(`/api/transactions?year=${year}&month=${month}`),
    summary: (year: number, month: number) =>
      request<MonthlySummaryDto>(`/api/transactions/summary?year=${year}&month=${month}`),
    create: (payload: UpsertTransactionRequest) =>
      request<TransactionDto>('/api/transactions', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    update: (id: number, payload: UpsertTransactionRequest) =>
      request<TransactionDto>(`/api/transactions/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    remove: (id: number) =>
      request<void>(`/api/transactions/${id}`, { method: 'DELETE' }),
  },
};
