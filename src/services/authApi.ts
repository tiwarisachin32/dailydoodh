import type {
  AuthUser,
  DerivedSubscriptionState,
  EmployeePermissions,
  EmployeeResponsibilityMode,
  HealthResponse,
  ShopSummary,
  SupportedLocale,
} from '../types/api';
import { apiRequest } from './apiClient';

export interface AuthSessionPayload {
  user: AuthUser;
  shop: ShopSummary | null;
  subscriptionState?: DerivedSubscriptionState | null;
  employeePermissions?: EmployeePermissions | null;
  employeeResponsibility?: EmployeeResponsibilityMode | null;
}

export const authApi = {
  async getHealth(): Promise<HealthResponse> {
    const res = await apiRequest<HealthResponse>('/api/health');
    return res.data;
  },

  async login(identifier: string, password: string): Promise<AuthSessionPayload> {
    const res = await apiRequest<AuthSessionPayload>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    return res.data;
  },

  async logout(): Promise<void> {
    await apiRequest<{ loggedOut: boolean }>('/api/auth/logout', {
      method: 'POST',
    });
  },

  async getMe(): Promise<AuthSessionPayload> {
    const res = await apiRequest<AuthSessionPayload>('/api/auth/me');
    return res.data;
  },

  async updatePreferences(
    preferredLocale: SupportedLocale
  ): Promise<{ user: AuthUser }> {
    const res = await apiRequest<{ user: AuthUser }>('/api/auth/preferences', {
      method: 'PATCH',
      body: JSON.stringify({ preferredLocale }),
    });
    return res.data;
  },

  async changePassword(
    currentPassword: string,
    newPassword: string
  ): Promise<{ user: AuthUser; message: string }> {
    const res = await apiRequest<{ user: AuthUser; message: string }>(
      '/api/auth/change-password',
      {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      }
    );
    return res.data;
  },
};

