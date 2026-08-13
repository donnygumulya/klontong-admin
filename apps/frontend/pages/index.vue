<template>
  <div class="min-h-screen flex items-center justify-center text-slate-400">
    Loading…
  </div>
</template>

<script setup lang="ts">
const auth = useAuthStore();
navigateTo(auth.isAuthenticated ? '/products' : '/login');
</script>
