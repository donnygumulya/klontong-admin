<template>
  <div class="min-h-screen flex items-center justify-center px-4">
    <div class="w-full max-w-sm bg-white rounded-xl shadow-sm border border-slate-200 p-8">
      <h1 class="text-xl font-semibold text-slate-800 mb-1">Klontong Admin</h1>
      <p class="text-sm text-slate-500 mb-6">Sign in to manage products.</p>

      <form class="space-y-4" @submit.prevent="handleSubmit">
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Email</label>
          <input
            v-model="email"
            type="email"
            required
            autocomplete="email"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
            placeholder="admin@klontong.test"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Password</label>
          <input
            v-model="password"
            type="password"
            required
            autocomplete="current-password"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
            placeholder="••••••••"
          />
        </div>

        <p v-if="error" class="text-sm text-red-600">{{ error }}</p>

        <button
          type="submit"
          :disabled="submitting"
          class="w-full bg-slate-900 text-white rounded-lg py-2 text-sm font-medium hover:bg-slate-700 disabled:opacity-50"
        >
          {{ submitting ? 'Signing in…' : 'Sign in' }}
        </button>
      </form>

      <p class="text-sm text-slate-500 mt-6 text-center">
        No account?
        <NuxtLink to="/register" class="text-slate-900 font-medium hover:underline">Register</NuxtLink>
      </p>

      <div class="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-400">
        <p>Test accounts (see README):</p>
        <p>admin@klontong.test / Admin123!</p>
        <p>staff@klontong.test / Staff123!</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'guest' });

const auth = useAuthStore();
const route = useRoute();

const email = ref('');
const password = ref('');
const submitting = ref(false);
const error = ref<string | null>(null);

async function handleSubmit() {
  submitting.value = true;
  error.value = null;
  try {
    await auth.login(email.value, password.value);
    const redirect = (route.query.redirect as string) || '/products';
    await navigateTo(redirect);
  } catch (e: any) {
    error.value = e?.data?.message ?? 'Invalid email or password.';
  } finally {
    submitting.value = false;
  }
}
</script>
