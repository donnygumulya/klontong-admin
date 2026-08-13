<template>
  <div class="min-h-screen flex items-center justify-center px-4">
    <div class="w-full max-w-sm bg-white rounded-xl shadow-sm border border-slate-200 p-8">
      <h1 class="text-xl font-semibold text-slate-800 mb-1">Create account</h1>
      <p class="text-sm text-slate-500 mb-6">New accounts are staff-level by default.</p>

      <form class="space-y-4" @submit.prevent="handleSubmit">
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Name</label>
          <input
            v-model="name"
            type="text"
            required
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Email</label>
          <input
            v-model="email"
            type="email"
            required
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Password</label>
          <input
            v-model="password"
            type="password"
            required
            minlength="8"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
          />
          <p class="text-xs text-slate-400 mt-1">At least 8 characters.</p>
        </div>

        <p v-if="error" class="text-sm text-red-600">{{ error }}</p>

        <button
          type="submit"
          :disabled="submitting"
          class="w-full bg-slate-900 text-white rounded-lg py-2 text-sm font-medium hover:bg-slate-700 disabled:opacity-50"
        >
          {{ submitting ? 'Creating account…' : 'Create account' }}
        </button>
      </form>

      <p class="text-sm text-slate-500 mt-6 text-center">
        Already have an account?
        <NuxtLink to="/login" class="text-slate-900 font-medium hover:underline">Sign in</NuxtLink>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'guest' });

const auth = useAuthStore();
const name = ref('');
const email = ref('');
const password = ref('');
const submitting = ref(false);
const error = ref<string | null>(null);

async function handleSubmit() {
  submitting.value = true;
  error.value = null;
  try {
    await auth.register(name.value, email.value, password.value);
    await navigateTo('/products');
  } catch (e: any) {
    const msg = e?.data?.message;
    error.value = Array.isArray(msg) ? msg.join(', ') : msg ?? 'Registration failed.';
  } finally {
    submitting.value = false;
  }
}
</script>
