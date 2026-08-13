/** Applied on /login and /register so already-authenticated users skip straight through. */
export default defineNuxtRouteMiddleware(() => {
  const auth = useAuthStore();
  if (auth.isAuthenticated) {
    return navigateTo('/products');
  }
});
