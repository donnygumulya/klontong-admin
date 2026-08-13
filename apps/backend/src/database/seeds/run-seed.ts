import 'reflect-metadata';
import { config } from 'dotenv';
import * as bcrypt from 'bcrypt';
import { AppDataSource } from '../data-source';
import { User, UserRole } from '../../users/user.entity';
import { Category } from '../../categories/category.entity';
import { Product } from '../../products/product.entity';

config();

const CATEGORY_NAMES = [
  'Snacks',
  'Beverages',
  'Household',
  'Personal Care',
  'Instant Food',
  'Dairy',
  'Frozen Food',
  'Cigarettes',
  'Stationery',
  'Baby Care',
];

const PRODUCT_NOUNS = [
  'Ciki Ciki',
  'Kerupuk Udang',
  'Teh Botol',
  'Kopi Sachet',
  'Mie Instan',
  'Sabun Cuci',
  'Shampoo Sachet',
  'Susu Kental Manis',
  'Minyak Goreng',
  'Gula Pasir',
  'Beras Premium',
  'Sarden Kaleng',
  'Biskuit Coklat',
  'Air Mineral',
  'Deterjen Bubuk',
  'Pasta Gigi',
  'Rokok Filter',
  'Buku Tulis',
  'Pulpen',
  'Popok Bayi',
];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomSku(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return Array.from({ length: 6 }, () => randomItem(chars.split(''))).join('');
}

async function seed() {
  await AppDataSource.initialize();
  console.log('Connected to database. Seeding...');

  const userRepo = AppDataSource.getRepository(User);
  const categoryRepo = AppDataSource.getRepository(Category);
  const productRepo = AppDataSource.getRepository(Product);

  // --- Users ---
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@klontong.test';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'Admin123!';
  const staffEmail = process.env.SEED_STAFF_EMAIL ?? 'staff@klontong.test';
  const staffPassword = process.env.SEED_STAFF_PASSWORD ?? 'Staff123!';

  const existingAdmin = await userRepo.findOne({ where: { email: adminEmail } });
  if (!existingAdmin) {
    await userRepo.save(
      userRepo.create({
        email: adminEmail,
        name: 'Admin Toko',
        passwordHash: await bcrypt.hash(adminPassword, 10),
        role: UserRole.ADMIN,
      }),
    );
    console.log(`Created admin user: ${adminEmail} / ${adminPassword}`);
  }

  const existingStaff = await userRepo.findOne({ where: { email: staffEmail } });
  if (!existingStaff) {
    await userRepo.save(
      userRepo.create({
        email: staffEmail,
        name: 'Staff Toko',
        passwordHash: await bcrypt.hash(staffPassword, 10),
        role: UserRole.STAFF,
      }),
    );
    console.log(`Created staff user: ${staffEmail} / ${staffPassword}`);
  }

  // --- Categories ---
  const categories: Category[] = [];
  for (const name of CATEGORY_NAMES) {
    let cat = await categoryRepo.findOne({ where: { name } });
    if (!cat) {
      cat = await categoryRepo.save(categoryRepo.create({ name }));
    }
    categories.push(cat);
  }
  console.log(`Ensured ${categories.length} categories.`);

  // --- Products ---
  const targetCount = Number(process.env.SEED_PRODUCT_COUNT ?? 100);
  const existingProductCount = await productRepo.count();
  const toCreate = Math.max(0, targetCount - existingProductCount);

  const usedSkus = new Set(
    (await productRepo.find({ select: ['sku'] })).map((p) => p.sku),
  );

  const products: Partial<Product>[] = [];
  for (let i = 0; i < toCreate; i++) {
    let sku = randomSku();
    while (usedSkus.has(sku)) sku = randomSku();
    usedSkus.add(sku);

    const category = randomItem(categories);
    products.push({
      sku,
      name: `${randomItem(PRODUCT_NOUNS)} ${Math.floor(Math.random() * 900) + 100}`,
      description: 'A popular item sold by our store',
      categoryId: category.id,
      weight: Math.floor(Math.random() * 950) + 50,
      width: Math.floor(Math.random() * 20) + 3,
      length: Math.floor(Math.random() * 20) + 3,
      height: Math.floor(Math.random() * 20) + 3,
      image: `https://picsum.photos/seed/${sku}/400/400`,
      price: (Math.floor(Math.random() * 100) + 5) * 500,
      isActive: Math.random() > 0.15,
      stock: Math.floor(Math.random() * 300),
    });
  }

  if (products.length) {
    await productRepo.save(products);
    console.log(`Created ${products.length} products.`);
  } else {
    console.log('Product count already meets target; skipped.');
  }

  await AppDataSource.destroy();
  console.log('Seeding complete.');
}

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
