import { defineStore } from 'pinia';
import type { PaginationMeta, Product, ProductPayload } from '~/types';
import { createProductService } from '~/services/product.service';

export interface ProductFilters {
  search: string;
  categoryId: number | undefined;
  isActive: string | undefined;
  sortBy: string;
  sortOrder: 'ASC' | 'DESC';
  page: number;
  limit: number;
}

const DEFAULT_FILTERS: ProductFilters = {
  search: '',
  categoryId: undefined,
  isActive: undefined,
  sortBy: 'createdAt',
  sortOrder: 'DESC',
  page: 1,
  limit: 20,
};

export const useProductsStore = defineStore('products', () => {
  const items = ref<Product[]>([]);
  const meta = ref<PaginationMeta>({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const loading = ref(false);
  const error = ref<string | null>(null);
  const filters = reactive<ProductFilters>({ ...DEFAULT_FILTERS });

  function resetFilters() {
    Object.assign(filters, DEFAULT_FILTERS);
  }

  async function fetchProducts() {
    loading.value = true;
    error.value = null;
    try {
      const api = useApiFetch();
      const service = createProductService(api);
      const res = await service.list({
        page: filters.page,
        limit: filters.limit,
        search: filters.search || undefined,
        categoryId: filters.categoryId,
        isActive: filters.isActive,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
      });
      items.value = res.data;
      if (res.meta) meta.value = res.meta;
    } catch (e: any) {
      error.value = extractErrorMessage(e);
      items.value = [];
    } finally {
      loading.value = false;
    }
  }

  async function archiveProduct(id: number) {
    const api = useApiFetch();
    const service = createProductService(api);
    await service.archive(id);
    await fetchProducts();
  }

  async function createProduct(payload: ProductPayload) {
    const api = useApiFetch();
    const service = createProductService(api);
    return (await service.create(payload)).data;
  }

  async function updateProduct(id: number, payload: Partial<ProductPayload>) {
    const api = useApiFetch();
    const service = createProductService(api);
    return (await service.update(id, payload)).data;
  }

  async function getProduct(id: number) {
    const api = useApiFetch();
    const service = createProductService(api);
    return (await service.get(id)).data;
  }

  return {
    items,
    meta,
    loading,
    error,
    filters,
    resetFilters,
    fetchProducts,
    archiveProduct,
    createProduct,
    updateProduct,
    getProduct,
  };
});

function extractErrorMessage(e: any): string {
  const msg = e?.data?.message;
  if (Array.isArray(msg)) return msg.join(', ');
  if (typeof msg === 'string') return msg;
  return 'Something went wrong while talking to the server.';
}
