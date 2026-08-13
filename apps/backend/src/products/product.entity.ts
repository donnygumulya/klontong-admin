import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Category } from '../categories/category.entity';

@Entity('products')
@Index(['name'])
export class Product {
  @PrimaryGeneratedColumn()
  id: number;

  @Index({ unique: true })
  @Column()
  sku: string;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @ManyToOne(() => Category, { eager: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'categoryId' })
  category: Category;

  @Column()
  categoryId: number;

  /** grams */
  @Column({ type: 'int', default: 0 })
  weight: number;

  /** cm */
  @Column({ type: 'int', default: 0 })
  width: number;

  @Column({ type: 'int', default: 0 })
  length: number;

  @Column({ type: 'int', default: 0 })
  height: number;

  @Column({ type: 'varchar', nullable: true })
  image: string | null;

  /** Stored in the smallest currency unit (Rupiah, no decimals) to avoid float issues. */
  @Column({ type: 'int' })
  price: number;

  @Column({ default: true })
  isActive: boolean;

  @Column({ type: 'int', default: 0 })
  stock: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  /** Soft delete / archive marker — non-null means archived. Excluded from default queries. */
  @DeleteDateColumn()
  deletedAt: Date | null;
}
