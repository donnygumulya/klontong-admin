import type { $Fetch } from 'ofetch';
import type { ApiEnvelope, Category } from '~/types';

export function createCategoryService(api: $Fetch) {
  return {
    list() {
      return api<ApiEnvelope<Category[]>>('/categories');
    },
  };
}
