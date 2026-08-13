import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Product } from './product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { QueryProductDto } from './dto/query-product.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productsRepo: Repository<Product>,
  ) {}

  async findAll(query: QueryProductDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.productsRepo
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category');

    if (query.search) {
      // ILIKE = case-insensitive search on Postgres; matches name or SKU.
      qb.andWhere('(product.name ILIKE :search OR product.sku ILIKE :search)', {
        search: `%${query.search}%`,
      });
    }

    if (query.categoryId) {
      qb.andWhere('product.categoryId = :categoryId', {
        categoryId: query.categoryId,
      });
    }

    if (query.isActive !== undefined) {
      qb.andWhere('product.isActive = :isActive', {
        isActive: query.isActive === 'true',
      });
    }

    qb.orderBy(`product.${query.sortBy ?? 'createdAt'}`, query.sortOrder ?? 'DESC');
    qb.skip((page - 1) * limit).take(limit);

    const [items, total] = await qb.getManyAndCount();

    return {
      data: items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async findOne(id: number): Promise<Product> {
    const product = await this.productsRepo.findOne({ where: { id } });
    if (!product) throw new NotFoundException(`Product #${id} not found`);
    return product;
  }

  async create(dto: CreateProductDto): Promise<Product> {
    const product = this.productsRepo.create({
      ...dto,
      sku: dto.sku.toUpperCase(),
    });
    return this.save(product);
  }

  async update(id: number, dto: UpdateProductDto): Promise<Product> {
    const product = await this.findOne(id);
    Object.assign(product, dto, dto.sku ? { sku: dto.sku.toUpperCase() } : {});
    return this.save(product);
  }

  /** Soft delete (archive) — row is kept but excluded from default queries via deletedAt. */
  async archive(id: number): Promise<void> {
    const product = await this.findOne(id);
    await this.productsRepo.softRemove(product);
  }

  async restore(id: number): Promise<Product> {
    await this.productsRepo.restore(id);
    return this.findOne(id);
  }

  private async save(product: Product): Promise<Product> {
    try {
      return await this.productsRepo.save(product);
    } catch (err) {
      // Postgres unique_violation error code is 23505 — translate to a clean 409.
      if (
        err instanceof QueryFailedError &&
        (err as unknown as { code?: string }).code === '23505'
      ) {
        throw new ConflictException(`SKU "${product.sku}" is already in use`);
      }
      throw err;
    }
  }
}
