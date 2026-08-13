<template>
  <div class="max-w-3xl mx-auto px-4 py-8">
    <div class="mb-6">
      <NuxtLink to="/products" class="text-sm text-slate-500 hover:text-slate-800">&larr; Back to products</NuxtLink>
      <h1 class="text-2xl font-semibold text-slate-800 mt-2">New Product</h1>
    </div>

    <div class="bg-white border border-slate-200 rounded-xl p-6">
      <ProductForm ref="formRef" submit-label="Create Product" @submit="handleSubmit" />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ProductPayload } from '~/types';

definePageMeta({ middleware: 'auth' });

const store = useProductsStore();
const formRef = ref();

async function handleSubmit(payload: ProductPayload) {
  try {
    const created = await store.createProduct(payload);
    await navigateTo(`/products/${created.id}`);
  } catch (e: any) {
    const msg = e?.data?.message;
    formRef.value?.setError(Array.isArray(msg) ? msg.join(', ') : msg ?? 'Failed to create product.');
  }
}
</script>
