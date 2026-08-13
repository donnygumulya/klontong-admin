<template>
  <form class="space-y-5" @submit.prevent="handleSubmit">
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">SKU *</label>
        <input
          v-model="form.sku"
          type="text"
          required
          placeholder="MHZVTK"
          class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-slate-800"
        />
        <p class="text-xs text-slate-400 mt-1">Uppercase letters, numbers, dashes. Must be unique.</p>
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Name *</label>
        <input
          v-model="form.name"
          type="text"
          required
          class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
        />
      </div>
    </div>

    <div>
      <label class="block text-sm font-medium text-slate-700 mb-1">Description</label>
      <textarea
        v-model="form.description"
        rows="3"
        class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
      ></textarea>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Category *</label>
        <select
          v-model="form.categoryId"
          required
          class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
        >
          <option value="" disabled>Select category</option>
          <option v-for="c in categoriesStore.items" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Price (Rp) *</label>
        <input
          v-model.number="form.price"
          type="number"
          min="0"
          required
          class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
        />
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Stock</label>
        <input
          v-model.number="form.stock"
          type="number"
          min="0"
          class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
        />
      </div>
    </div>

    <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Weight (g)</label>
        <input v-model.number="form.weight" type="number" min="0" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-800" />
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Width (cm)</label>
        <input v-model.number="form.width" type="number" min="0" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-800" />
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Length (cm)</label>
        <input v-model.number="form.length" type="number" min="0" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-800" />
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-700 mb-1">Height (cm)</label>
        <input v-model.number="form.height" type="number" min="0" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-800" />
      </div>
    </div>

    <div>
      <label class="block text-sm font-medium text-slate-700 mb-1">Image URL</label>
      <input
        v-model="form.image"
        type="text"
        placeholder="https://example.com/image.jpg"
        class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
      />
      <div v-if="form.image" class="mt-2 flex items-center gap-2">
        <img
          :src="form.image"
          alt="Preview"
          class="h-16 w-16 rounded object-cover border border-slate-200"
          @error="imageError = true"
        />
        <span v-if="imageError" class="text-xs text-amber-600">Couldn't load this image — check the URL.</span>
      </div>
    </div>

    <label class="flex items-center gap-2 text-sm text-slate-700">
      <input v-model="form.isActive" type="checkbox" class="rounded border-slate-300" />
      Active (visible for sale)
    </label>

    <p v-if="errorMessage" class="text-sm text-red-600">{{ errorMessage }}</p>

    <div class="flex gap-3 pt-2">
      <button
        type="submit"
        :disabled="submitting"
        class="bg-slate-900 text-white text-sm font-medium rounded-lg px-5 py-2 hover:bg-slate-700 disabled:opacity-50"
      >
        {{ submitting ? 'Saving…' : submitLabel }}
      </button>
      <NuxtLink to="/products" class="text-sm text-slate-500 px-5 py-2 hover:text-slate-800">
        Cancel
      </NuxtLink>
    </div>
  </form>
</template>

<script setup lang="ts">
import type { ProductPayload } from '~/types';

const props = defineProps<{
  initial?: Partial<ProductPayload>;
  submitLabel: string;
}>();

const emit = defineEmits<{
  submit: [payload: ProductPayload];
}>();

const categoriesStore = useCategoriesStore();
const submitting = ref(false);
const errorMessage = ref<string | null>(null);
const imageError = ref(false);

const form = reactive<ProductPayload & { categoryId: number | '' }>({
  sku: props.initial?.sku ?? '',
  name: props.initial?.name ?? '',
  description: props.initial?.description ?? '',
  categoryId: props.initial?.categoryId ?? '',
  weight: props.initial?.weight ?? 0,
  width: props.initial?.width ?? 0,
  length: props.initial?.length ?? 0,
  height: props.initial?.height ?? 0,
  image: props.initial?.image ?? '',
  price: props.initial?.price ?? 0,
  isActive: props.initial?.isActive ?? true,
  stock: props.initial?.stock ?? 0,
});

watch(() => form.image, () => { imageError.value = false; });

onMounted(() => {
  categoriesStore.fetchCategories();
});

async function handleSubmit() {
  errorMessage.value = null;
  if (!form.categoryId) {
    errorMessage.value = 'Please select a category.';
    return;
  }
  submitting.value = true;
  try {
    emit('submit', { ...form, sku: form.sku.toUpperCase(), categoryId: Number(form.categoryId) } as ProductPayload);
  } finally {
    submitting.value = false;
  }
}

/** Exposed so the parent page can show server-side errors (e.g. duplicate SKU). */
function setError(msg: string) {
  errorMessage.value = msg;
}
defineExpose({ setError });
</script>
