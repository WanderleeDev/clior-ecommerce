import type { Address } from '../../../domain/models/address';

export interface CreateAddressInput {
  label?: string | null;
  line1: string;
  line2?: string | null;
  city: string;
  province: string;
  postalCode: string;
  isDefault?: boolean;
}

export interface UpdateAddressInput {
  label?: string | null;
  line1?: string;
  line2?: string | null;
  city?: string;
  province?: string;
  postalCode?: string;
  isDefault?: boolean;
}

export abstract class AddressRepositoryPort {
  abstract listByUser(userId: string): Promise<Address[]>;
  abstract findById(id: string): Promise<Address | null>;
  abstract create(input: CreateAddressInput & { userId: string }): Promise<Address>;
  abstract update(id: string, data: UpdateAddressInput): Promise<Address | null>;
  abstract remove(id: string): Promise<boolean>;
  abstract setDefault(userId: string, addressId: string): Promise<void>;
}