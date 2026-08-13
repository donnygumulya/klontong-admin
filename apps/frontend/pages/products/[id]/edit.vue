<template>
  <div class="max-w-3xl mx-auto px-4 py-8">
    <div class="mb-6">
      <NuxtLink :to="`/products/${route.params.id}`" class="text-sm text-slate-500 hover:text-slate-800">
        &larr; Back to product
      </NuxtLink>
      <h1 class="text-2xl font-semibold text-slate-800 mt-2">Edit Product</h1>
    </div>

    <div v-if="loading" class="bg-white border border-slate-200 rounded-xl p-8 animate-pulse space-y-3">
      <div class="h-4 bg-slate-100 rounded w-1/2"></div>
      <div class="h-24 bg-slate-100 rounded"></div>
    </div>

    <div v-else-if="loadError" class="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
      <p class="text-red-700 font-medium mb-2">Couldn't load this product</p>
      <p class="text-sm text-red-600">{{ loadError }}</p>
    </div>

    <div v-else class="bg-white border border-slate-200 rounded-xl p-6">
      <ProductForm
        ref="formRef"
        :initial="initialValues"
        submit-label="Save Changes"
        @submit="handleSubmit"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Product, ProductPayload } from '~/types';

definePageMeta({ middleware: 'auth' });

const route = useRoute();
const store = useProductsStore();

const loading = ref(true);
const loadError = ref<string | null>(null);
const product = ref<Product | null>(null);
const formRef = ref();

const initialValues = computed<Partial<ProductPayload> | undefined>(() => {
  if (!product.value) return undefined;
  return {
    sku: product.value.sku,
    name: product.value.name,
    description: product.value.description ?? '',
    categoryId: product.value.categoryId,
    weight: product.value.weight,
    width: product.value.width,
    length: product.value.length,
    height: product.value.height,
    image: product.value.image ?? '',
    price: product.value.price,
    isActive: product.value.isActive,
    stock: product.value.stock,
  };
});

async function load() {
  loading.value = true;
  loadError.value = null;
  try {
    product.value = await store.getProduct(Number(route.params.id));
  } catch (e: any) {
    loadError.value = e?.data?.message ?? 'Product not found.';
  } finally {
    loading.value = false;
  }
}

async function handleSubmit(payload: ProductPayload) {
  if (!product.value) return;
  try {
    await store.updateProduct(product.value.id, payload);
    await navigateTo(`/products/${product.value.id}`);
  } catch (e: any) {
    const msg = e?.data?.message;
    formRef.value?.setError(Array.isArray(msg) ? msg.join(', ') : msg ?? 'Failed to save changes.');
  }
}

onMounted(load);
</script>
