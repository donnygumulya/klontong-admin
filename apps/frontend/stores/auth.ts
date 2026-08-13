import { defineStore } from 'pinia';
import type { AuthUser } from '~/types';
import { createAuthService } from '~/services/auth.service';

/**
 * Tokens are kept in cookies (not localStorage) so they're available during
 * Nuxt SSR route middleware, with sameSite=lax as a pragmatic CSRF guard.
 * See ARCHITECTURE.md for why httpOnly cookies were out of scope here.
 */
export const useAuthStore = defineStore('auth', () => {
  const accessToken = useCookie<string | null>('klontong_access_token', {
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
  });
  const refreshToken = useCookie<string | null>('klontong_refresh_token', {
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
  });
  const user = useState<AuthUser | null>('klontong_user', () => null);

  const isAuthenticated = computed(() => !!accessToken.value);

  function setSession(tokens: { accessToken: string; refreshToken: string }, u: AuthUser) {
    accessToken.value = tokens.accessToken;
    refreshToken.value = tokens.refreshToken;
    user.value = u;
  }

  function logout() {
    accessToken.value = null;
    refreshToken.value = null;
    user.value = null;
  }

  async function login(email: string, password: string) {
    const config = useRuntimeConfig();
    const api = $fetch.create({ baseURL: config.public.apiBase });
    const service = createAuthService(api);
    const res = await service.login(email, password);
    setSession(res.data, res.data.user);
    return res.data.user;
  }

  async function register(name: string, email: string, password: string) {
    const config = useRuntimeConfig();
    const api = $fetch.create({ baseURL: config.public.apiBase });
    const service = createAuthService(api);
    const res = await service.register(name, email, password);
    setSession(res.data, res.data.user);
    return res.data.user;
  }

  /** Rehydrates `user` from the API using the stored access token (e.g. after a page refresh). */
  async function fetchCurrentUser() {
    if (!accessToken.value) return null;
    try {
      const api = useApiFetch();
      const service = createAuthService(api);
      const res = await service.me();
      user.value = res.data;
      return res.data;
    } catch {
      logout();
      return null;
    }
  }

  return {
    accessToken,
    refreshToken,
    user,
    isAuthenticated,
    login,
    register,
    logout,
    fetchCurrentUser,
  };
});
