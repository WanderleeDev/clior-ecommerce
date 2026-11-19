import { Injectable } from '@nestjs/common';
import { BrandRepositoryPort } from '../ports/out/brand-repository.port';
import { ListBrandsPort } from '../ports/in/list-brands.port';
import type { Brand } from '../../domain/models/brand';

@Injectable()
export class ListBrandsUseCase extends ListBrandsPort {
  constructor(private readonly repository: BrandRepositoryPort) {
    super();
  }

  async execute(): Promise<Brand[]> {
    return this.repository.findAll();
  }
}
