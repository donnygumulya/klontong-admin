import { defineStore } from 'pinia';
import type { Category } from '~/types';
import { createCategoryService } from '~/services/category.service';

export const useCategoriesStore = defineStore('categories', () => {
  const items = ref<Category[]>([]);
  const loaded = ref(false);
  const loading = ref(false);

  async function fetchCategories(force = false) {
    if (loaded.value && !force) return;
    loading.value = true;
    try {
      const api = useApiFetch();
      const service = createCategoryService(api);
      const res = await service.list();
      items.value = res.data;
      loaded.value = true;
    } finally {
      loading.value = false;
    }
  }

  return { items, loading, fetchCategories };
});
