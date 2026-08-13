import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './category.entity';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly repo: Repository<Category>,
  ) {}

  findAll(): Promise<Category[]> {
    return this.repo.find({ order: { name: 'ASC' } });
  }

  findOrCreate(name: string): Promise<Category> {
    return this.repo
      .findOne({ where: { name } })
      .then((existing) => existing ?? this.repo.save(this.repo.create({ name })));
  }
}
