import type { $Fetch } from 'ofetch';
import type { ApiEnvelope, AuthUser } from '~/types';

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

/** Thin wrapper around the /auth endpoints. Takes an api client so it stays testable. */
export function createAuthService(api: $Fetch) {
  return {
    login(email: string, password: string) {
      return api<ApiEnvelope<AuthResponse>>('/auth/login', {
        method: 'POST',
        body: { email, password },
      });
    },
    register(name: string, email: string, password: string) {
      return api<ApiEnvelope<AuthResponse>>('/auth/register', {
        method: 'POST',
        body: { name, email, password },
      });
    },
    me() {
      return api<ApiEnvelope<AuthUser>>('/auth/me');
    },
  };
}
