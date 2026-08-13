# Architecture Note - Klontong Admin

Dokumen ini menjelaskan keputusan teknis utama di balik implementasi, bukan
sekedar mendeskripsikan apa yang dibangun. Ditulis untuk dibaca sekali oleh
engineer lain sebelum mereka mulai mengubah kode ini.

---

## 1. Kenapa PostgreSQL

Brief memberi pilihan PostgreSQL dibanding MongoDB :

- Data produk toko klontong pada dasarnya **relasional dan punya constraint
  yang jelas**: SKU harus unik, setiap produk harus punya kategori yang valid
  (foreign key), harga & stock adalah angka dengan invariant sederhana. Ini
  persis kasus yang constraint-enforcement PostgreSQL (unique index, foreign
  key, NOT NULL) tangani secara native. Di MongoDB, constraint semacam ini
  harus divalidasi di application layer, yang lebih rawan bug saat sistem
  berkembang dan ditulis oleh lebih dari satu orang.
- Kebutuhan **server-side pagination, search, filter, dan sort** yang
  disebutkan di brief adalah pola query relasional standar (`WHERE`,
  `ORDER BY`, `LIMIT/OFFSET`) yang dioptimalkan lewat B-tree index. Tidak ada
  kebutuhan skema fleksibel (seperti nested array) yang biasanya jadi alasan memilih MongoDB.
- Transaksi (misalnya nanti: kurangi stock saat ada order, atau audit log yang
  harus konsisten dengan perubahan data) lebih natural dengan ACID transaction
  PostgreSQL dibanding multi-document transaction MongoDB.

---

## 2. Struktur Backend (NestJS)

Modul dipecah per domain (`auth`, `users`, `categories`, `products`), bukan
per-layer (semua controller di satu folder, semua service di folder lain).
Alasannya: begitu tim bertambah, kemungkinan besar orang akan bekerja per fitur
("saya bagian product", "kamu kerjakan otentikasi"), bukan per layer teknis,
struktur folder mengikuti garis kerja tim yang paling mungkin.

```
src/
  auth/          register, login, refresh, JWT strategy, guards
  users/         entity + service (password hash tidak pernah keluar dari sini)
  categories/    kategori produk (read-only untuk saat ini)
  products/      entity, DTO (create/update/query), service, controller
  common/        exception filter, response interceptor, roles guard/decorator
                 -> lintas-domain, sengaja dipisah supaya tidak numpuk di satu module
  database/      koneksi TypeORM CLI, migration, seeder
```

**Keputusan desain per-layer di dalam tiap modul:**

- **Entity** hanya mendeskripsikan schema (kolom, index, relasi) dan tidak ada
  business logic di dalamnya.
- **DTO + `class-validator`** menangani validasi di boundary HTTP (`whitelist:
  true, forbidNonWhitelisted: true` secara global) dan payload dengan field asing
  ditolak, bukan diam-diam diabaikan. Ini mencegah kelas bug "saya kira field X
  ke-update tapi ternyata typo nama field-nya".
- **Service** berisi business logic dan satu-satunya layer yang bicara ke
  repository TypeORM. Controller tidak pernah query database langsung.
- **Global exception filter + response interceptor** memastikan setiap response
  sukses maupun error punya bentuk konsisten (`{success, data, meta?}` vs
  `{success:false, statusCode, error, message, ...}`), supaya frontend tidak
  perlu menebak-nebak bentuk response per endpoint.

**Soft delete**: kolom `deletedAt` (fitur bawaan TypeORM: `@DeleteDateColumn`)
dipakai untuk "archive" produk. Query default otomatis mengecualikan row yang
sudah di-soft-delete, tanpa perlu menulis `WHERE deletedAt IS NULL` manual di
setiap query — mengurangi risiko lupa filter itu di satu tempat dan bocor data
"terhapus" ke UI.

---

## 3. Struktur Frontend (Nuxt 3)

```
pages/            routing berbasis file (Nuxt convention)
  products/index.vue        -> list (fokus utama: pagination/search/filter/sort)
  products/create.vue       -> form create
  products/[id].vue         -> detail
  products/[id]/edit.vue    -> form edit (reuse ProductForm.vue)
stores/            Pinia — satu store per domain: auth, products, categories
services/          fungsi murni (terima $fetch client, return promise) —
                    tidak bergantung pada Vue/Nuxt context, gampang di-unit-test
composables/       useApiFetch (bikin $fetch client dengan token + 401 handling),
                    useDebounceFn (dipakai untuk search input)
components/        ProductForm.vue — dipakai ulang di create & edit, supaya
                    validasi & layout form tidak dobel-tulis
middleware/        auth.ts (protect halaman), guest.ts (redirect kalau sudah login)
```

**Kenapa ada `services/` terpisah dari `stores/`**: store (Pinia) menyimpan
*state* (list produk, filter aktif, loading/error flag) dan meng-orchestrate
kapan data di-fetch ulang. Service hanya tahu cara connect ke satu endpoint HTTP
dan tidak tahu apa-apa soal state. Pemisahan ini yang membuat service gampang
di-mock di test tanpa perlu boot seluruh Pinia store.

**State filter/search/sort/page disinkronkan ke URL query string** (bukan
disimpan di localStorage atau cuma di memory). Alasan: URL query
bisa di-share ("coba lihat produk kategori Snacks yang stok-nya rendah, ini
linknya"), tetap ada setelah refresh browser, dan tidak butuh browser storage
API sama sekali.

**Kenapa tidak pakai Nuxt `useFetch`/`useAsyncData` untuk semua request**:
untuk data yang benar-benar butuh SSR (misalnya render awal halaman publik),
`useAsyncData` lebih cocok. Tapi untuk halaman admin yang selalu berada di
belakang auth guard (`middleware: 'auth'`), SSR data-fetching tidak banyak
menambah nilai dan halaman ini toh tidak akan pernah di-render untuk visitor
anonim/crawler. Maka dipilih pendekatan client-driven fetch lewat Pinia action
yang dipanggil di `onMounted`, yang lebih mudah di-reason-about untuk pola
"refetch setiap kali filter berubah" dibanding menyusun ulang key reaktif
`useAsyncData`.

---

## 4. Desain API Contract

Prefix global `/api/v1` — versioning di URL dipilih karena paling eksplisit
dan paling mudah di-cache/di-route di layer infrastruktur (reverse proxy,
API gateway) dibanding versioning lewat header.

**Bentuk response, selalu konsisten:**

```jsonc
// Sukses (single resource)
{ "success": true, "data": { "id": 1, "name": "..." } }

// Sukses (list, dengan pagination)
{
  "success": true,
  "data": [ /* array produk */ ],
  "meta": { "page": 1, "limit": 20, "total": 452, "totalPages": 23 }
}

// Error
{
  "success": false,
  "statusCode": 400,
  "error": "Bad Request",
  "message": ["price must not be less than 0"],
  "path": "/api/v1/products",
  "timestamp": "2026-08-13T04:00:00.000Z"
}
```

**Kenapa amplop (envelope) `{success, data}` dan bukan return resource
langsung**: begitu endpoint lain butuh metadata tambahan (pagination, rate
limit info, dsb), bentuknya tidak berubah drastis — tinggal tambah field `meta`
tanpa breaking existing consumer yang hanya baca `data`.

**Query pagination/search/filter/sort** (`GET /products`):

```
GET /products?page=1&limit=20&search=ciki&categoryId=3&isActive=true&sortBy=price&sortOrder=ASC
```

Semua parameter opsional dengan default masuk akal (`page=1, limit=20,
sortBy=createdAt, sortOrder=DESC`), supaya `GET /products` tanpa parameter apa
pun tetap menghasilkan response yang berguna — ini mengurangi kejutan di
frontend saat filter belum diisi user.

**HTTP status & method** mengikuti konvensi REST standar: `POST` untuk create
(201 secara default Nest), `PATCH` (bukan `PUT`) untuk update karena payload
edit produk memang partial, `DELETE` untuk archive (soft delete — response
tetap 200 dengan body kosong, bukan hard-delete row).

---

## 5. Trade-off Karena Batas Waktu

Dipilih untuk **tidak** dikerjakan penuh, demi menjaga fokus pada vertical
slice yang paling penting (auth + product CRUD + list experience yang solid):

| Yang di-skip | Kenapa | Dampak |
|---|---|---|

| Refresh-token silent retry di frontend (interceptor yang otomatis refresh lalu retry request yang gagal karena 401) | Butuh state machine tambahan (queue request yang gagal saat refresh in-flight) yang mudah salah kalau terburu-buru | User perlu login ulang saat access token (15 menit) habis, bukan auto-refresh transparan 

| Role-based access control yang benar-benar di-enforce | Brief hanya minta *rencana* penambahan RBAC, bukan implementasi penuh | Field `role` & `RolesGuard`/`@Roles()` sudah ada tapi belum dipasang di endpoint manapun 

| Audit log | Brief hanya minta rencana | Perubahan data produk tidak tercatat siapa/kapan 

| Upload gambar produk (file, bukan URL) | Butuh object storage (S3-compatible) + validasi file yang di luar scope 8 jam | Field `image` hanya menerima URL

| E2E test | Prioritas waktu ke unit test yang menguji business logic langsung | Belum ada test yang menembak endpoint HTTP sungguhan + database asli

| Docker image untuk backend/frontend | Fokus waktu ke fitur inti; docker-compose hanya untuk Postgres | Deployment container untuk app perlu ditambahkan sebelum production |

---

## 6. Dari 100 Produk ke 100.000 Produk

Perubahan yang dibutuhkan, diurutkan dari yang paling murah ke paling mahal:

1. **Index yang sudah ada cukup untuk pagination & filter dasar** (index di
   `sku`, `categoryId`, `isActive`, `deletedAt`) — ini sudah disiapkan di
   migration awal, jadi `WHERE categoryId = ? AND isActive = ?` tetap cepat di
   100k baris.
2. **Search berbasis `ILIKE '%...%'` perlu diganti.** Pattern `%prefix%` tidak
   bisa memakai B-tree index secara efisien (leading wildcard). Solusi
   bertahap:
   - Jangka pendek: tambahkan **GIN index dengan ekstensi `pg_trgm`** —
     perubahan minimal (satu migration), tetap pakai `ILIKE`, tapi sekarang
     bisa pakai index.
   - Jangka menengah: pindah ke **PostgreSQL full-text search** (`tsvector` +
     `to_tsquery`) kalau kebutuhan search makin kompleks (multi-kata, ranking
     relevansi).
3. **Keyset/cursor pagination** menggantikan `OFFSET` untuk halaman jauh di
   belakang. `OFFSET 50000` tetap harus scan 50.000 baris sebelum mengambil
   baris ke-50.001 — lambat di skala besar. Cursor pagination (`WHERE id >
   :lastId ORDER BY id LIMIT 20`) tidak punya masalah ini, dengan trade-off
   tidak bisa lompat langsung ke "halaman 500".
4. **Read replica** untuk query list/search (baca berat) terpisah dari
   primary yang menangani write (create/update produk) — mengurangi kontensi
   di primary saat traffic baca jauh lebih besar dari tulis, yang biasanya
   terjadi di sistem katalog produk.
5. **Caching** (Redis) untuk kombinasi filter yang sering diakses (misalnya
   "produk aktif kategori X, halaman 1") dengan invalidation saat produk di
   kategori itu berubah.
6. **Seeder tidak akan scale ke 100k lewat single `INSERT` array besar** —
   di volume itu perlu batch insert (chunk 1000-5000 baris per statement) atau
   `COPY` command PostgreSQL yang jauh lebih cepat dari `INSERT` biasa.

---

## 7. Rencana Role-Based Access Control

Fondasinya sudah ada dan tidak butuh perubahan schema:

- `User.role` (`enum: admin | staff`) sudah di JWT payload sejak awal.
- `RolesGuard` + `@Roles()` decorator sudah ditulis dan siap dipasang, contoh:

  ```ts
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Delete(':id')
  archive(@Param('id') id: number) { ... }
  ```

Langkah penambahan:
1. Definisikan aturan per-endpoint: misalnya *staff* boleh create/edit produk,
   tapi archive/delete hanya *admin*. Ini keputusan bisnis, bukan teknis dan
   perlu dikonfirmasi ke pemilik toko.
2. Pasang `@Roles()` di endpoint yang relevan.
3. Di frontend, hide/disable tombol yang user tidak punya izin (UX),
   tapi **tetap andalkan backend sebagai source of truth** dimana guard frontend
   hanya kosmetik, bukan security boundary.
4. Kalau kebutuhan berkembang jadi permission granular (bukan cuma 2 role),
   pertimbangkan pindah dari role-based ke permission-based (tabel
   `permissions` + `role_permissions`) supaya tidak perlu redeploy code setiap
   kali ada role baru.

---

## 8. Rencana Audit Logging

Tabel baru `audit_logs`:

```sql
CREATE TABLE audit_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  action VARCHAR NOT NULL,       -- 'product.create' | 'product.update' | 'product.archive'
  entity_type VARCHAR NOT NULL,  -- 'product'
  entity_id INTEGER NOT NULL,
  changes JSONB,                 -- diff before/after, misal { "price": [30000, 32000] }
  created_at TIMESTAMP DEFAULT now()
);
```

Cara mengisinya, dari yang paling sederhana ke paling robust:
1. **Manual di service layer**: tiap method `create/update/archive` di
   `ProductsService` menulis satu baris audit log setelah operasi sukses.
   Cepat diimplementasikan, tapi mudah lupa ditambahkan di endpoint baru.
2. **TypeORM subscriber** (`@EventSubscriber`) yang listen ke `afterInsert`/
   `afterUpdate`/`afterSoftRemove` pada entity `Product` — lebih sulit lupa
   karena tidak bergantung pada developer mengingat menulis log manual di
   setiap tempat, tapi butuh akses ke "siapa yang melakukan ini" (user id dari
   request) yang tidak otomatis tersedia di level entity subscriber — perlu
   request-scoped context (`AsyncLocalStorage` atau `nestjs-cls`) untuk
   menjembatani ini.
3. Endpoint baru `GET /audit-logs?entityType=product&entityId=86` untuk
   menampilkan histori perubahan satu produk di halaman detail.

---

## 9. Apa yang Sengaja Tidak Dibangun

Lihat bagian "Yang Sengaja Tidak Dibangun" di README.md, daftar lengkapnya
ada di sana supaya tidak duplikat. Alasan singkatnya secara umum: brief
eksplisit meminta *penjelasan rencana*, bukan implementasi penuh, untuk RBAC
dan audit logging; dan untuk hal-hal lain (refresh-token silent retry, upload
gambar, E2E test, Docker image aplikasi) waktu dialokasikan ke vertical slice
inti (auth + product CRUD + list experience) supaya itu benar-benar solid,
alih-alih banyak fitur setengah jadi.
