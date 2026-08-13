import type { $Fetch } from 'ofetch';
import type {
  ApiEnvelope,
  Product,
  ProductListParams,
  ProductPayload,
} from '~/types';

/** Thin wrapper around the /products endpoints. Takes an api client so it stays testable. */
export function createProductService(api: $Fetch) {
  return {
    list(params: ProductListParams) {
      return api<ApiEnvelope<Product[]>>('/products', { params });
    },
    get(id: number) {
      return api<ApiEnvelope<Product>>(`/products/${id}`);
    },
    create(payload: ProductPayload) {
      return api<ApiEnvelope<Product>>('/products', {
        method: 'POST',
        body: payload,
      });
    },
    update(id: number, payload: Partial<ProductPayload>) {
      return api<ApiEnvelope<Product>>(`/products/${id}`, {
        method: 'PATCH',
        body: payload,
      });
    },
    archive(id: number) {
      return api<ApiEnvelope<null>>(`/products/${id}`, { method: 'DELETE' });
    },
    restore(id: number) {
      return api<ApiEnvelope<Product>>(`/products/${id}/restore`, {
        method: 'POST',
      });
    },
  };
}
