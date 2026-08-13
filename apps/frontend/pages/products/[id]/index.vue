<template>
  <div class="max-w-3xl mx-auto px-4 py-8">
    <NuxtLink to="/products" class="text-sm text-slate-500 hover:text-slate-800">&larr; Back to products</NuxtLink>

    <div v-if="loading" class="mt-6 bg-white border border-slate-200 rounded-xl p-8 animate-pulse space-y-3">
      <div class="h-6 bg-slate-100 rounded w-1/3"></div>
      <div class="h-4 bg-slate-100 rounded w-1/2"></div>
      <div class="h-24 bg-slate-100 rounded"></div>
    </div>

    <div v-else-if="error" class="mt-6 bg-red-50 border border-red-200 rounded-xl p-8 text-center">
      <p class="text-red-700 font-medium mb-2">Couldn't load this product</p>
      <p class="text-sm text-red-600 mb-4">{{ error }}</p>
      <button class="bg-red-600 text-white text-sm rounded-lg px-4 py-2 hover:bg-red-700" @click="load">
        Try again
      </button>
    </div>

    <div v-else-if="product" class="mt-6 bg-white border border-slate-200 rounded-xl p-6">
      <div class="flex items-start justify-between gap-4">
        <div class="flex items-start gap-4">
          <img
            v-if="product.image"
            :src="product.image"
            alt=""
            class="h-20 w-20 rounded-lg object-cover border border-slate-200"
          />
          <div>
            <h1 class="text-xl font-semibold text-slate-800">{{ product.name }}</h1>
            <p class="text-sm text-slate-500 font-mono">{{ product.sku }}</p>
            <span
              class="inline-block mt-2 text-xs px-2 py-0.5 rounded-full"
              :class="product.isActive ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'"
            >
              {{ product.isActive ? 'Active' : 'Inactive' }}
            </span>
          </div>
        </div>
        <NuxtLink
          :to="`/products/${product.id}/edit`"
          class="bg-slate-900 text-white text-sm font-medium rounded-lg px-4 py-2 hover:bg-slate-700 shrink-0"
        >
          Edit
        </NuxtLink>
      </div>

      <p v-if="product.description" class="mt-4 text-sm text-slate-600">{{ product.description }}</p>

      <dl class="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
        <div>
          <dt class="text-slate-400">Category</dt>
          <dd class="text-slate-800 font-medium">{{ product.category?.name }}</dd>
        </div>
        <div>
          <dt class="text-slate-400">Price</dt>
          <dd class="text-slate-800 font-medium">{{ formatPrice(product.price) }}</dd>
        </div>
        <div>
          <dt class="text-slate-400">Stock</dt>
          <dd class="text-slate-800 font-medium">{{ product.stock }}</dd>
        </div>
        <div>
          <dt class="text-slate-400">Weight</dt>
          <dd class="text-slate-800 font-medium">{{ product.weight }} g</dd>
        </div>
        <div>
          <dt class="text-slate-400">Dimensions</dt>
          <dd class="text-slate-800 font-medium">{{ product.width }} × {{ product.length }} × {{ product.height }} cm</dd>
        </div>
        <div>
          <dt class="text-slate-400">Last updated</dt>
          <dd class="text-slate-800 font-medium">{{ new Date(product.updatedAt).toLocaleDateString() }}</dd>
        </div>
      </dl>

      <div class="mt-6 pt-4 border-t border-slate-100">
        <button class="text-red-500 hover:text-red-700 text-sm font-medium" @click="handleArchive">
          Archive product
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Product } from '~/types';

definePageMeta({ middleware: 'auth' });

const route = useRoute();
const store = useProductsStore();

const product = ref<Product | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);

async function load() {
  loading.value = true;
  error.value = null;
  try {
    product.value = await store.getProduct(Number(route.params.id));
  } catch (e: any) {
    error.value = e?.data?.message ?? 'Product not found.';
  } finally {
    loading.value = false;
  }
}

async function handleArchive() {
  if (!product.value) return;
  if (!confirm(`Archive "${product.value.name}"?`)) return;
  await store.archiveProduct(product.value.id);
  await navigateTo('/products');
}

function formatPrice(v: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(v);
}

onMounted(load);
</script>
