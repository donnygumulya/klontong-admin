import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitSchema1700000000000 implements MigrationInterface {
  name = 'InitSchema1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "users_role_enum" AS ENUM('admin', 'staff');
    `);

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" SERIAL PRIMARY KEY,
        "email" varchar NOT NULL,
        "name" varchar NOT NULL,
        "passwordHash" varchar NOT NULL,
        "role" "users_role_enum" NOT NULL DEFAULT 'staff',
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
      );
      CREATE UNIQUE INDEX "IDX_users_email" ON "users" ("email");
    `);

    await queryRunner.query(`
      CREATE TABLE "categories" (
        "id" SERIAL PRIMARY KEY,
        "name" varchar NOT NULL,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now()
      );
      CREATE UNIQUE INDEX "IDX_categories_name" ON "categories" ("name");
    `);

    await queryRunner.query(`
      CREATE TABLE "products" (
        "id" SERIAL PRIMARY KEY,
        "sku" varchar NOT NULL,
        "name" varchar NOT NULL,
        "description" text,
        "categoryId" integer NOT NULL,
        "weight" integer NOT NULL DEFAULT 0,
        "width" integer NOT NULL DEFAULT 0,
        "length" integer NOT NULL DEFAULT 0,
        "height" integer NOT NULL DEFAULT 0,
        "image" varchar,
        "price" integer NOT NULL,
        "isActive" boolean NOT NULL DEFAULT true,
        "stock" integer NOT NULL DEFAULT 0,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMP,
        CONSTRAINT "FK_products_category" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE RESTRICT
      );
      CREATE UNIQUE INDEX "IDX_products_sku" ON "products" ("sku");
      CREATE INDEX "IDX_products_name" ON "products" ("name");
      CREATE INDEX "IDX_products_deletedAt" ON "products" ("deletedAt");
      CREATE INDEX "IDX_products_categoryId" ON "products" ("categoryId");
      CREATE INDEX "IDX_products_isActive" ON "products" ("isActive");
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "products";`);
    await queryRunner.query(`DROP TABLE "categories";`);
    await queryRunner.query(`DROP TABLE "users";`);
    await queryRunner.query(`DROP TYPE "users_role_enum";`);
  }
}
