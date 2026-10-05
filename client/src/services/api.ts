import { auth } from '../firebase';
import { Category, Resource, Store, Transaction, UserProfile, UserRole } from '../types';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api/v1';

export async function apiRequest<T = any>(endpoint: string, options: RequestInit = {}): Promise<{ success: boolean; data: T; message?: string }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {})
  };

  if (auth.currentUser) {
    try {
      const token = await auth.currentUser.getIdToken();
      headers['Authorization'] = `Bearer ${token}`;
    } catch (e) {
      console.warn('Failed to retrieve token for API request', e);
    }
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'API request failed');
  }
  return data;
}

export interface AdminStats {
  totalUsers: number;
  studentCount: number;
  storeCount: number;
  adminCount: number;
  verifiedStores: number;
  pendingStoreVerifications: number;
  totalListings: number;
  pendingListings: number;
  approvedListings: number;
  peerListings: number;
  storeListings: number;
  totalTransactions: number;
  grossMerchandiseValue: number;
}

export const api = {
  // Categories
  getCategories: () => apiRequest<Category[]>('/categories'),
  createCategory: (payload: { categoryName: string; description?: string }) => 
    apiRequest<Category>('/categories', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  deleteCategory: (id: string) => 
    apiRequest<{ categoryId: string }>(`/categories/${id}`, {
      method: 'DELETE'
    }),

  // Resources
  getResources: (params: Record<string, string> = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest<Resource[]>(`/resources${query ? `?${query}` : ''}`);
  },
  getResourceById: (id: string) => apiRequest<Resource>(`/resources/${id}`),
  createResource: (payload: Partial<Resource>) => apiRequest<Resource>('/resources', {
    method: 'POST',
    body: JSON.stringify(payload)
  }),
  updateResource: (id: string, payload: Partial<Resource>) => apiRequest<Resource>(`/resources/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  }),
  deleteResource: (id: string) => apiRequest<{ message: string }>(`/resources/${id}`, {
    method: 'DELETE'
  }),

  // Stores
  getStores: () => apiRequest<Store[]>('/stores'),
  getStoreById: (id: string) => apiRequest<{ store: Store; inventory: Resource[] }>(`/stores/${id}`),
  registerStore: (payload: Partial<Store>) => apiRequest<Store>('/stores/register', {
    method: 'POST',
    body: JSON.stringify(payload)
  }),

  // Transactions
  createTransaction: (payload: { resourceId: string; quantity?: number; transactionType?: string; notes?: string }) => 
    apiRequest<Transaction>('/transactions', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  getMyTransactions: () => apiRequest<Transaction[]>('/transactions/my-transactions'),
  updateTransactionStatus: (id: string, status: string) =>
    apiRequest<{ transactionId: string; status: string }>(`/transactions/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    }),

  // Paystack Payments
  initializePayment: (payload: { resourceId: string; quantity?: number; notes?: string }) =>
    apiRequest<{
      transactionId: string;
      orderCode: string;
      amount: number;
      reference: string;
      authorization_url: string;
      access_code: string;
      publicKey: string;
    }>('/payments/initialize', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  verifyPayment: (reference: string) =>
    apiRequest<{
      transaction: Transaction;
      reference: string;
      orderCode: string;
      amount: number;
      status: string;
    }>(`/payments/verify/${encodeURIComponent(reference)}`),
  payExistingOrder: (transactionId: string) =>
    apiRequest<{
      transactionId: string;
      orderCode: string;
      amount: number;
      reference: string;
      authorization_url: string;
      access_code: string;
      publicKey: string;
    }>(`/payments/pay-order/${transactionId}`, {
      method: 'POST'
    }),
  getPaymentConfig: () =>
    apiRequest<{ publicKey: string }>('/payments/config'),

  // Auth & Profile
  syncProfile: (payload: Partial<UserProfile>) => apiRequest<UserProfile>('/auth/sync', {
    method: 'POST',
    body: JSON.stringify(payload)
  }),
  getProfile: () => apiRequest<UserProfile>('/auth/me'),
  claimAdminRole: (adminPasskey: string) => apiRequest<UserProfile>('/auth/claim-admin', {
    method: 'POST',
    body: JSON.stringify({ adminPasskey })
  }),
  getAdminWhitelist: () => apiRequest<{ allowedEmails: string[] }>('/auth/admin-whitelist'),

  // Admin Module API
  getAdminStats: () => apiRequest<AdminStats>('/admin/stats'),
  getAdminStores: () => apiRequest<Store[]>('/admin/stores'),
  reviewStoreVerification: (storeId: string, verificationStatus: 'verified' | 'rejected' | 'pending') =>
    apiRequest<{ storeId: string; verificationStatus: string }>(`/admin/stores/${storeId}/verification`, {
      method: 'PATCH',
      body: JSON.stringify({ verificationStatus })
    }),
  getAdminResources: () => apiRequest<Resource[]>('/admin/resources'),
  moderateResource: (resourceId: string, status: 'approved' | 'rejected' | 'pending') =>
    apiRequest<{ resourceId: string; status: string }>(`/admin/resources/${resourceId}/moderation`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    }),
  getAdminUsers: () => apiRequest<UserProfile[]>('/admin/users'),
  updateUserRole: (userId: string, role: UserRole) =>
    apiRequest<{ userId: string; role: string }>(`/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role })
    }),

  // Notifications API
  getNotifications: () => apiRequest<any[]>('/notifications'),
  markNotificationRead: (id: string) =>
    apiRequest<{ notificationId: string; read: boolean }>(`/notifications/${id}/read`, {
      method: 'PATCH'
    }),
  markAllNotificationsRead: () =>
    apiRequest<{ updatedCount: number }>('/notifications/mark-all-read', {
      method: 'PATCH'
    }),
  clearNotifications: () =>
    apiRequest<{ deletedCount: number }>('/notifications', {
      method: 'DELETE'
    })
};
