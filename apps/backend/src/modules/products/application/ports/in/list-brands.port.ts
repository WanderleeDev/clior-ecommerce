import type { Brand } from '../../../domain/models/brand';

export abstract class ListBrandsPort {
  abstract execute(): Promise<Brand[]>;
}
