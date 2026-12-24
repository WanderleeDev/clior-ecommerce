import { Injectable, NotFoundException } from '@nestjs/common';
import { AddressRepositoryPort, type CreateAddressInput, type UpdateAddressInput } from '../ports/out/address-repository.port';
import type { Address } from '../../domain/models/address';

@Injectable()
export class AddressService {
  constructor(private readonly repo: AddressRepositoryPort) {}

  async list(userId: string): Promise<Address[]> {
    return this.repo.listByUser(userId);
  }

  async get(userId: string, id: string): Promise<Address> {
    const addr = await this.repo.findById(id);
    if (!addr || addr.userId !== userId) throw new NotFoundException('Address not found');
    return addr;
  }

  async create(userId: string, input: CreateAddressInput): Promise<Address> {
    const existing = await this.repo.listByUser(userId);
    const shouldBeDefault = existing.length === 0 || input.isDefault === true;
    if (shouldBeDefault) {
      for (const a of existing) {
        if (a.isDefault) await this.repo.update(a.id, { isDefault: false });
      }
    }
    return this.repo.create({ ...input, userId, isDefault: shouldBeDefault });
  }

  async update(userId: string, id: string, data: UpdateAddressInput): Promise<Address> {
    const addr = await this.repo.findById(id);
    if (!addr || addr.userId !== userId) throw new NotFoundException('Address not found');
    if (data.isDefault === true) {
      const existing = await this.repo.listByUser(userId);
      for (const a of existing) {
        if (a.id !== id && a.isDefault) await this.repo.update(a.id, { isDefault: false });
      }
    }
    const updated = await this.repo.update(id, data);
    if (!updated) throw new NotFoundException('Address not found');
    return updated;
  }

  async remove(userId: string, id: string): Promise<void> {
    const addr = await this.repo.findById(id);
    if (!addr || addr.userId !== userId) throw new NotFoundException('Address not found');
    const wasDefault = addr.isDefault;
    await this.repo.remove(id);
    if (wasDefault) {
      const remaining = await this.repo.listByUser(userId);
      if (remaining.length > 0) {
        await this.repo.update(remaining[0].id, { isDefault: true });
      }
    }
  }

  async setDefault(userId: string, id: string): Promise<Address> {
    const addr = await this.repo.findById(id);
    if (!addr || addr.userId !== userId) throw new NotFoundException('Address not found');
    const existing = await this.repo.listByUser(userId);
    for (const a of existing) {
      if (a.id !== id && a.isDefault) await this.repo.update(a.id, { isDefault: false });
    }
    const updated = await this.repo.update(id, { isDefault: true });
    if (!updated) throw new NotFoundException('Address not found');
    return updated;
  }
}