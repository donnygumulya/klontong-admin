/**
 * Central HTTP client for talking to the NestJS backend.
 * - Injects the bearer token from the auth store on every request.
 * - On 401, clears the session and redirects to /login (no silent
 *   refresh-and-retry — see ARCHITECTURE.md for the trade-off).
 */
export const useApiFetch = () => {
  const config = useRuntimeConfig();
  const auth = useAuthStore();

  return $fetch.create({
    baseURL: config.public.apiBase,
    onRequest({ options }) {
      if (auth.accessToken) {
        const headers = new Headers(options.headers as HeadersInit);
        headers.set('Authorization', `Bearer ${auth.accessToken}`);
        options.headers = headers;
      }
    },
    onResponseError({ response }) {
      if (response.status === 401 && import.meta.client) {
        auth.logout();
        navigateTo('/login');
      }
    },
  });
};
