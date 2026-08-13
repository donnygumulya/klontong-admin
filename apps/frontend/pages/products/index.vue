<template>
  <div class="max-w-6xl mx-auto px-4 py-8">
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-2xl font-semibold text-slate-800">Products</h1>
      <NuxtLink
        to="/products/create"
        class="bg-slate-900 text-white text-sm font-medium rounded-lg px-4 py-2 hover:bg-slate-700"
      >
        + New Product
      </NuxtLink>
    </div>

    <!-- Filters -->
    <div class="bg-white border border-slate-200 rounded-xl p-4 mb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
      <div class="lg:col-span-2">
        <label class="block text-xs font-medium text-slate-500 mb-1">Search (name or SKU)</label>
        <input
          v-model="searchInput"
          type="text"
          placeholder="e.g. Ciki Ciki or MHZVTK"
          class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
          @input="onSearchInput"
        />
      </div>

      <div>
        <label class="block text-xs font-medium text-slate-500 mb-1">Category</label>
        <select
          v-model="categorySelect"
          class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
          @change="onFilterChange"
        >
          <option value="">All categories</option>
          <option v-for="c in categoriesStore.items" :key="c.id" :value="c.id">
            {{ c.name }}
          </option>
        </select>
      </div>

      <div>
        <label class="block text-xs font-medium text-slate-500 mb-1">Status</label>
        <select
          v-model="statusSelect"
          class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
          @change="onFilterChange"
        >
          <option value="">All statuses</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>

      <div>
        <label class="block text-xs font-medium text-slate-500 mb-1">Sort by</label>
        <div class="flex gap-1">
          <select
            v-model="sortBySelect"
            class="flex-1 rounded-lg border border-slate-300 px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
            @change="onFilterChange"
          >
            <option value="createdAt">Newest</option>
            <option value="name">Name</option>
            <option value="price">Price</option>
            <option value="stock">Stock</option>
          </select>
          <button
            type="button"
            class="rounded-lg border border-slate-300 px-3 text-sm hover:bg-slate-50"
            :title="store.filters.sortOrder === 'ASC' ? 'Ascending' : 'Descending'"
            @click="toggleSortOrder"
          >
            {{ store.filters.sortOrder === 'ASC' ? '↑' : '↓' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Loading state -->
    <div v-if="store.loading" class="bg-white border border-slate-200 rounded-xl p-8">
      <div class="animate-pulse space-y-3">
        <div v-for="n in 6" :key="n" class="h-10 bg-slate-100 rounded"></div>
      </div>
    </div>

    <!-- Error state -->
    <div
      v-else-if="store.error"
      class="bg-red-50 border border-red-200 rounded-xl p-8 text-center"
    >
      <p class="text-red-700 font-medium mb-2">Couldn't load products</p>
      <p class="text-sm text-red-600 mb-4">{{ store.error }}</p>
      <button
        class="bg-red-600 text-white text-sm rounded-lg px-4 py-2 hover:bg-red-700"
        @click="store.fetchProducts()"
      >
        Try again
      </button>
    </div>

    <!-- Empty state -->
    <div
      v-else-if="store.items.length === 0"
      class="bg-white border border-slate-200 rounded-xl p-12 text-center"
    >
      <p class="text-slate-600 font-medium mb-1">No products found</p>
      <p class="text-sm text-slate-400 mb-4">
        Try adjusting your search or filters, or add a new product.
      </p>
      <NuxtLink
        to="/products/create"
        class="inline-block bg-slate-900 text-white text-sm font-medium rounded-lg px-4 py-2 hover:bg-slate-700"
      >
        + New Product
      </NuxtLink>
    </div>

    <!-- Product table -->
    <div v-else class="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-slate-50 text-slate-500 text-left">
          <tr>
            <th class="px-4 py-3 font-medium">Product</th>
            <th class="px-4 py-3 font-medium">SKU</th>
            <th class="px-4 py-3 font-medium">Category</th>
            <th class="px-4 py-3 font-medium text-right">Price</th>
            <th class="px-4 py-3 font-medium text-right">Stock</th>
            <th class="px-4 py-3 font-medium">Status</th>
            <th class="px-4 py-3 font-medium"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="p in store.items" :key="p.id" class="hover:bg-slate-50">
            <td class="px-4 py-3">
              <NuxtLink :to="`/products/${p.id}`" class="font-medium text-slate-800 hover:underline">
                {{ p.name }}
              </NuxtLink>
            </td>
            <td class="px-4 py-3 text-slate-500 font-mono text-xs">{{ p.sku }}</td>
            <td class="px-4 py-3 text-slate-500">{{ p.category?.name }}</td>
            <td class="px-4 py-3 text-right text-slate-700">{{ formatPrice(p.price) }}</td>
            <td class="px-4 py-3 text-right text-slate-700">{{ p.stock }}</td>
            <td class="px-4 py-3">
              <span
                class="inline-block text-xs px-2 py-0.5 rounded-full"
                :class="p.isActive ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'"
              >
                {{ p.isActive ? 'Active' : 'Inactive' }}
              </span>
            </td>
            <td class="px-4 py-3 text-right space-x-3 whitespace-nowrap">
              <NuxtLink :to="`/products/${p.id}/edit`" class="text-slate-500 hover:text-slate-900 text-xs font-medium">
                Edit
              </NuxtLink>
              <button
                class="text-red-500 hover:text-red-700 text-xs font-medium"
                @click="handleArchive(p)"
              >
                Archive
              </button>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- Pagination -->
      <div class="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-sm text-slate-500">
        <span>
          Showing {{ rangeStart }}–{{ rangeEnd }} of {{ store.meta.total }} products
        </span>
        <div class="flex items-center gap-2">
          <button
            class="px-3 py-1 rounded-lg border border-slate-300 disabled:opacity-40 hover:bg-slate-50"
            :disabled="store.filters.page <= 1"
            @click="goToPage(store.filters.page - 1)"
          >
            Prev
          </button>
          <span>Page {{ store.filters.page }} of {{ store.meta.totalPages }}</span>
          <button
            class="px-3 py-1 rounded-lg border border-slate-300 disabled:opacity-40 hover:bg-slate-50"
            :disabled="store.filters.page >= store.meta.totalPages"
            @click="goToPage(store.filters.page + 1)"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Product } from '~/types';

definePageMeta({ middleware: 'auth' });

const store = useProductsStore();
const categoriesStore = useCategoriesStore();
const route = useRoute();
const router = useRouter();

// --- Restore filters from the URL so search/filter/sort/page survive a
// refresh or a shared link (search state persistence). ---
function hydrateFiltersFromQuery() {
  const q = route.query;
  store.filters.search = (q.search as string) ?? '';
  store.filters.categoryId = q.categoryId ? Number(q.categoryId) : undefined;
  store.filters.isActive = (q.isActive as string) || undefined;
  store.filters.sortBy = (q.sortBy as string) || 'createdAt';
  store.filters.sortOrder = (q.sortOrder as 'ASC' | 'DESC') || 'DESC';
  store.filters.page = q.page ? Number(q.page) : 1;
}

function syncQueryFromFilters() {
  router.replace({
    query: {
      search: store.filters.search || undefined,
      categoryId: store.filters.categoryId,
      isActive: store.filters.isActive,
      sortBy: store.filters.sortBy,
      sortOrder: store.filters.sortOrder,
      page: store.filters.page > 1 ? store.filters.page : undefined,
    },
  });
}

const searchInput = ref(store.filters.search);
const categorySelect = ref(store.filters.categoryId ?? '');
const statusSelect = ref(store.filters.isActive ?? '');
const sortBySelect = ref(store.filters.sortBy);

const debouncedSearch = useDebounceFn(() => {
  store.filters.search = searchInput.value;
  store.filters.page = 1;
  refresh();
}, 400);

function onSearchInput() {
  debouncedSearch();
}

function onFilterChange() {
  store.filters.categoryId = categorySelect.value ? Number(categorySelect.value) : undefined;
  store.filters.isActive = statusSelect.value || undefined;
  store.filters.sortBy = sortBySelect.value;
  store.filters.page = 1;
  refresh();
}

function toggleSortOrder() {
  store.filters.sortOrder = store.filters.sortOrder === 'ASC' ? 'DESC' : 'ASC';
  refresh();
}

function goToPage(page: number) {
  if (page < 1 || page > store.meta.totalPages) return;
  store.filters.page = page;
  refresh();
}

async function refresh() {
  syncQueryFromFilters();
  await store.fetchProducts();
}

async function handleArchive(p: Product) {
  if (!confirm(`Archive "${p.name}"? It will be hidden from the active list but not deleted.`)) return;
  await store.archiveProduct(p.id);
}

const rangeStart = computed(() =>
  store.meta.total === 0 ? 0 : (store.meta.page - 1) * store.meta.limit + 1,
);
const rangeEnd = computed(() => Math.min(store.meta.page * store.meta.limit, store.meta.total));

function formatPrice(v: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(v);
}

onMounted(async () => {
  hydrateFiltersFromQuery();
  searchInput.value = store.filters.search;
  categorySelect.value = store.filters.categoryId ?? '';
  statusSelect.value = store.filters.isActive ?? '';
  sortBySelect.value = store.filters.sortBy;
  await categoriesStore.fetchCategories();
  await store.fetchProducts();
});
</script>
