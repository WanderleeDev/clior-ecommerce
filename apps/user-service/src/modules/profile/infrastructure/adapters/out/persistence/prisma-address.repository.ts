import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { AddressRepositoryPort } from 'src/modules/profile/application/ports/out/address-repository.port';
import type { Address } from 'src/modules/profile/domain/models/address';

@Injectable()
export class PrismaAddressRepository extends AddressRepositoryPort {
  constructor(private readonly prisma: PrismaService) { super(); }

  private toDomain(row: any): Address {
    return {
      id: row.id, userId: row.userId, label: row.label, line1: row.line1, line2: row.line2,
      city: row.city, province: row.province, postalCode: row.postalCode, isDefault: row.isDefault, createdAt: row.createdAt,
    };
  }

  async listByUser(userId: string): Promise<Address[]> {
    const rows = await this.prisma.address.findMany({ where: { userId } });
    return rows.map((r) => this.toDomain(r));
  }

  async findById(id: string): Promise<Address | null> {
    const row = await this.prisma.address.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async create(input: any): Promise<Address> {
    const row = await this.prisma.address.create({ data: input });
    return this.toDomain(row);
  }

  async update(id: string, data: any): Promise<Address | null> {
    try {
      const row = await this.prisma.address.update({ where: { id }, data });
      return this.toDomain(row);
    } catch {
      return null;
    }
  }

  async remove(id: string): Promise<boolean> {
    try {
      await this.prisma.address.delete({ where: { id } });
      return true;
    } catch {
      return false;
    }
  }

  async setDefault(userId: string, addressId: string): Promise<void> {
    await this.prisma.address.updateMany({ where: { userId }, data: { isDefault: false } });
    await this.prisma.address.update({ where: { id: addressId }, data: { isDefault: true } });
  }
}