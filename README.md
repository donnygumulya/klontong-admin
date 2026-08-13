# Klontong Admin

Admin system untuk mengelola produk toko klontong. Monorepo berisi backend
NestJS + PostgreSQL dan frontend Nuxt 3 + Pinia.

> README ini ditulis dengan asumsi akan dibaca oleh dua engineer lain yang harus melanjutkan project ini tanpa bantuan author.

---

## 1. Struktur Folder

```
/apps
  /backend          NestJS API (auth, products, categories)
    /src
      /auth          register/login/refresh, JWT strategy, guards
      /users         user entity + service (password hash disimpan di sini)
      /categories    kategori produk (untuk filter & dropdown)
      /products      entity, DTO (create/update/query), service, controller
      /common        exception filter, response interceptor, roles guard/decorator
      /database
        data-source.ts        koneksi TypeORM untuk CLI migration
        /migrations            migration SQL (bukan synchronize)
        /seeds/run-seed.ts     seeder (users, categories, ~100 produk)
      app.module.ts
      main.ts
    .env.example
  /frontend          Nuxt 3 app
    /pages
      login.vue, register.vue
      /products      index (list), create, [id] (detail), [id]/edit
    /stores          Pinia: auth, products, categories
    /services        auth.service.ts, product.service.ts, category.service.ts
                      (pure functions yang menerima $fetch client -> gampang di-test)
    /composables     useApiFetch (attach token, handle 401), useDebounceFn
    /components      ProductForm.vue (dipakai ulang di create & edit)
    /middleware      auth.ts (protect page), guest.ts (redirect kalau sudah login)
    .env.example
docker-compose.yml   Postgres untuk development lokal
README.md            (file ini)
ARCHITECTURE.md       architecture note (lihat bagian terpisah)
```

Frontend dan backend adalah dua aplikasi Node terpisah, masing-masing dengan
`package.json` sendiri. Tidak ada shared package/monorepo tooling (Nx, Turborepo,
dsb) — untuk scope project ini dianggap over-engineering. Trade-off ini dibahas
lebih lanjut di ARCHITECTURE.md.

---

## 2. Requirements

- Node.js 20+
- npm 10+
- Docker (untuk menjalankan PostgreSQL lewat docker-compose) atau PostgreSQL 16
  yang sudah diinstall di device

---

## 3. Setup

```bash
# 1. Jalankan PostgreSQL
docker compose up -d postgres

# 2. Setup backend
cd apps/backend
cp .env.example .env
npm install
npm run migration:run
npm run seed
npm run start:dev
# API berjalan di http://localhost:3001/api/v1
# Swagger docs di http://localhost:3001/api/docs

# 3. Setup frontend (di terminal terpisah)
cd apps/frontend
cp .env.example .env
npm install
npm run dev
# App berjalan di http://localhost:3000
```

Setelah kedua server jalan, buka `http://localhost:3000`, lalu login dengan akun
test di bawah.

---

## 4. Environment Variables

### `apps/backend/.env`

| Variable                | Deskripsi                                            | Default (dev)              |
|--------------------------|-------------------------------------------------------|------------------------------|
| `PORT`                  | Port HTTP server                                      | `3001`                       |
| `NODE_ENV`               | `development` / `production`                          | `development`                |
| `CORS_ORIGIN`            | Origin yang diizinkan untuk request browser            | `http://localhost:3000`      |
| `DB_HOST`                | Host PostgreSQL                                        | `localhost`                  |
| `DB_PORT`                | Port PostgreSQL                                        | `5432`                       |
| `DB_USERNAME`            | Username PostgreSQL                                    | `klontong`                   |
| `DB_PASSWORD`            | Password PostgreSQL                                    | `klontong`                   |
| `DB_DATABASE`            | Nama database                                          | `klontong_admin`             |
| `JWT_ACCESS_SECRET`      | Secret untuk access token (wajib diganti di production) | —                           |
| `JWT_ACCESS_EXPIRES_IN`  | Umur access token                                      | `15m`                        |
| `JWT_REFRESH_SECRET`     | Secret untuk refresh token (wajib diganti di production)| —                           |
| `JWT_REFRESH_EXPIRES_IN` | Umur refresh token                                     | `7d`                         |
| `SEED_PRODUCT_COUNT`     | Jumlah produk yang dibuat seeder                       | `100`                        |
| `SEED_ADMIN_EMAIL/PASSWORD` | Kredensial akun admin hasil seed                    | lihat bagian Test Accounts   |
| `SEED_STAFF_EMAIL/PASSWORD` | Kredensial akun staff hasil seed                    | lihat bagian Test Accounts   |

### `apps/frontend/.env`

| Variable                | Deskripsi                       | Default                              |
|--------------------------|----------------------------------|----------------------------------------|
| `NUXT_PUBLIC_API_BASE`   | Base URL backend API             | `http://localhost:3001/api/v1`        |

---

## 5. Migration & Seeder

Schema dikelola lewat TypeORM migration (bukan `synchronize: true`), supaya
perubahan schema selalu eksplisit dan bisa direview lewat PR — penting begitu
lebih dari satu engineer bekerja di project yang sama.

```bash
cd apps/backend

# Jalankan migration (buat tabel users, categories, products)
npm run migration:run

# Rollback migration terakhir kalau perlu
npm run migration:revert

# Generate migration baru setelah mengubah entity
npm run migration:generate -- src/database/migrations/NamaMigrationBaru
```

Seeder membuat:
- 2 akun user (admin + staff)
- 10 kategori (Snacks, Beverages, Household, dst.)
- ~100 produk (jumlah diatur lewat `SEED_PRODUCT_COUNT`), dengan SKU acak yang
  dijamin unik, kombinasi kategori acak, dan ~15% berstatus tidak aktif supaya
  filter status ada datanya untuk dites.

```bash
npm run seed
```

Seeder bersifat idempotent untuk user & kategori (tidak akan membuat duplikat
kalau dijalankan ulang), dan hanya menambah produk baru sampai mencapai
`SEED_PRODUCT_COUNT` dan aman dijalankan berkali-kali.

---

## 6. Menjalankan Test

```bash
cd apps/backend
npm run test          # unit test (ProductsService)
npm run test:cov       # dengan coverage report
```

Test yang ada saat ini fokus pada `ProductsService` (validasi 404, normalisasi
SKU ke uppercase, kalkulasi meta pagination). Lihat bagian **Testing Gaps** di
bawah untuk apa yang belum dicover.

Frontend belum punya automated test.

---

## 7. Test Accounts

Setelah `npm run seed` dijalankan di backend:

| Role  | Email                  | Password    |
|-------|--------------------------|--------------|
| Admin | `admin@klontong.test`   | `Admin123!`  |
| Staff | `staff@klontong.test`   | `Staff123!`  |

Keduanya bisa login dan mengelola produk. Perbedaan role saat ini belum
membatasi akses (lihat "Bagaimana Anda akan menambahkan RBAC" di
ARCHITECTURE.md) — role sudah ada di data model dan di JWT payload, tapi
belum ada endpoint yang benar-benar di-restrict ke admin-only. Karena brief tidak secara eksplisit meminta
role-restricted endpoints, hanya meminta rencana penambahannya.

---

## 8. Ringkasan Keputusan Arsitektur

Detail lengkap ada di [`ARCHITECTURE.md`](./ARCHITECTURE.md). Ringkasnya:

- **Database**: PostgreSQL (sesuai instruksi user), diakses lewat TypeORM.
- **Auth**: JWT access + refresh token (stateless, tidak perlu session store),
  disimpan di cookie (bukan localStorage) di sisi frontend.
- **Soft delete**: kolom `deletedAt` di tabel `products` (fitur bawaan TypeORM),
  supaya data histori tetap ada dan bisa di-restore.
- **API response**: selalu `{ success, data, meta? }` untuk sukses, dan
  `{ success: false, statusCode, error, message, path, timestamp }` untuk error
  — konsisten di semua endpoint lewat global interceptor & exception filter.
- **State management frontend**: Pinia store per domain (`auth`, `products`,
  `categories`), dengan service layer terpisah (`/services`) yang murni
  fungsi HTTP supaya gampang di-mock kalau nanti ditambah test.
- **Filter/search/sort state** di halaman list disinkronkan ke URL query
  params, bukan localStorage supaya state bisa di-share lewat link dan tetap
  ada setelah refresh, tanpa bergantung pada browser storage.

---

## 9. Production Gaps

Bagian ini secara sadar membedakan "cukup untuk assignment ini" vs
"siap untuk production sungguhan".

### Security
- JWT secret & password di `.env.example` adalah placeholder — **wajib**
  diganti dengan secret yang di-generate random sebelum deploy.
- Belum ada rate limiting per-user/per-IP yang granular untuk endpoint login
  (baru ada global throttle 100 req/menit lewat `@nestjs/throttler`) — endpoint
  login idealnya punya limit lebih ketat untuk mencegah brute force.
- Refresh token disimpan sebagai JWT biasa, bukan di-hash & disimpan di DB
  dengan kemampuan revoke per-device. Production butuh token revocation list
  (misalnya table `refresh_tokens` dengan status revoked) supaya logout
  benar-benar invalidate token di server, bukan cuma menghapus cookie di client.
  Ini trade-off yang sengaja diambil karena butuh waktu tambahan.
- Belum ada CSRF protection eksplisit di luar `sameSite=lax` pada cookie.
- Input file upload untuk gambar produk belum ada — saat ini hanya menerima
  URL gambar, jadi tidak ada attack surface upload file, tapi ini juga
  berarti fitur upload gambar langsung belum tersedia.

### Performance
- Query pencarian pakai `ILIKE '%...%'` yang tidak bisa memakai index B-tree
  biasa secara efisien di dataset besar. Untuk 100.000+ produk, ini perlu
  diganti dengan `pg_trgm` GIN index atau full-text search (`tsvector`).
  Lihat pembahasan "100 -> 100.000 produk" di ARCHITECTURE.md.
- Belum ada caching layer (Redis) untuk endpoint yang sering diakses seperti
  daftar kategori.
- `eager: true` pada relasi `Product.category` berarti setiap query produk
  otomatis JOIN ke categories — cukup untuk satu tabel referensi kecil,
  tapi kalau relasi bertambah kompleks ini perlu ditinjau ulang.

### Logging / Observability
- Saat ini hanya `console.log`/Nest Logger bawaan ke stdout. Production perlu
  structured logging (misalnya pino/winston dengan format JSON) yang
  dikirim ke log aggregator (Datadog, CloudWatch, dst).
- Belum ada request tracing/correlation ID antar request.
- Belum ada application metrics (request rate, latency, error rate) atau
  health check endpoint (`/health`) untuk load balancer / orchestrator.
- Belum ada audit log untuk perubahan data produk (siapa mengubah apa, kapan)
  — lihat rencana di ARCHITECTURE.md.

### Deployment
- Belum ada Dockerfile untuk backend/frontend (hanya Postgres yang
  di-container lewat docker-compose).
  Production butuh multi-stage Dockerfile untuk masing-masing app.
- Belum ada CI/CD pipeline (lint, test, build, deploy otomatis).
- Belum ada strategi zero-downtime deployment / database migration rollout
  (misalnya expand-contract pattern untuk breaking schema change).
- Environment secrets masih di file `.env` — production perlu secret manager
  (AWS Secrets Manager, Vault, dst).

### Testing
- Unit test backend baru mencakup `ProductsService`. Belum ada:
  - Unit test untuk `AuthService` (hashing, token generation)
  - E2E test yang benar-benar hit database test
  - Test untuk validation DTO (edge case seperti SKU invalid, harga negatif)
- Frontend belum punya test sama sekali (component test untuk `ProductForm`,
  store test untuk `useProductsStore` adalah kandidat pertama).
- Belum ada test untuk concurrent SKU creation (race condition antara
  validasi dan insert — saat ini diamankan lewat unique constraint di DB level
  + error handling `23505`, tapi belum ada test yang membuktikannya).

### Data Migration
- Seeder ditulis untuk development, bukan untuk migrasi data produksi dari
  sistem lama toko klontong yang disebutkan di brief ("tooling yang ada masih
  sangat sederhana"). Kalau ada data existing (misalnya di spreadsheet),
  dibutuhkan script import terpisah dengan validasi & dedup SKU yang lebih
  ketat daripada seeder acak ini.
- Belum ada strategi backup & point-in-time recovery untuk database production.

---

## 10. Yang Sengaja Tidak Didevelop (untuk assignment ini)

- Role-based access control yang benar-benar membatasi endpoint (role sudah
  ada di data model, tapi belum di-enforce di controller manapun selain
  scaffolding `RolesGuard`/`@Roles()` yang siap dipakai).
- Upload gambar (hanya URL).
- Refresh token revocation / "logout dari semua device".
- Audit log.
- Automated E2E test & frontend test.
- Docker image untuk backend/frontend (hanya Postgres).

Alasan di setiap poin dan rencana implementasinya ada di **ARCHITECTURE.md**.
