<template>
  <div class="min-h-screen flex flex-col">
    <header v-if="auth.isAuthenticated" class="bg-white border-b border-slate-200 sticky top-0 z-10">
      <div class="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <NuxtLink to="/products" class="font-semibold text-slate-800">
          Klontong Admin
        </NuxtLink>
        <div class="flex items-center gap-4 text-sm">
          <span class="text-slate-500">
            {{ auth.user?.name }} · {{ auth.user?.role }}
          </span>
          <button
            class="text-slate-600 hover:text-red-600 font-medium"
            @click="handleLogout"
          >
            Log out
          </button>
        </div>
      </div>
    </header>
    <main class="flex-1">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
const auth = useAuthStore();

function handleLogout() {
  auth.logout();
  navigateTo('/login');
}
</script>
