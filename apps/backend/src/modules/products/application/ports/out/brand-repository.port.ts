import type { Brand } from '../../../domain/models/brand';

export abstract class BrandRepositoryPort {
  abstract findAll(): Promise<Brand[]>;
}
