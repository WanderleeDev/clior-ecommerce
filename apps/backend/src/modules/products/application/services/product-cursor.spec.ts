import { BadRequestException } from '@nestjs/common';
import { decodeCursor, encodeCursor, filtersHash } from './product-cursor';

// The plural fields arrive with T1; this alias keeps the assertions compiling
// while the production types are still being introduced.
type CursorQuery = Parameters<typeof decodeCursor>[1] & {
  brandIds?: string[];
  categoryIds?: string[];
};

const withFilters = (extra: Partial<CursorQuery> = {}): CursorQuery => ({ sort: 'newest', ...extra });

const cursorFor = (query: CursorQuery): string =>
  encodeCursor({
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    id: 'p-1',
    sort: 'newest',
    filtersHash: filtersHash(query),
  });

describe('product cursor multi-select filters (S3)', () => {
  it('normalizes brandIds order so the same selection keeps the hash', () => {
    expect(filtersHash(withFilters({ brandIds: ['b1', 'b2'] }))).toBe(
      filtersHash(withFilters({ brandIds: ['b2', 'b1'] })),
    );
  });

  it('changes the hash when the brandIds selection differs', () => {
    expect(filtersHash(withFilters({ brandIds: ['b1', 'b2'] }))).not.toBe(
      filtersHash(withFilters({ brandIds: ['b1', 'b3'] })),
    );
  });

  it('normalizes categoryIds order so the same selection keeps the hash', () => {
    expect(filtersHash(withFilters({ categoryIds: ['c1', 'c2'] }))).toBe(
      filtersHash(withFilters({ categoryIds: ['c2', 'c1'] })),
    );
  });

  it('does not mutate the caller arrays while hashing', () => {
    const brands = ['b2', 'b1'];
    const categories = ['c2', 'c1'];
    filtersHash(withFilters({ brandIds: brands, categoryIds: categories }));
    expect(brands).toEqual(['b2', 'b1']);
    expect(categories).toEqual(['c2', 'c1']);
  });

  it('accepts a cursor when the multi-selection is only reordered', () => {
    const raw = cursorFor(withFilters({ brandIds: ['b1', 'b2'], categoryIds: ['c1', 'c2'] }));

    expect(() => decodeCursor(raw, withFilters({ brandIds: ['b2', 'b1'], categoryIds: ['c2', 'c1'] }))).not.toThrow();
  });

  it('rejects a cursor issued for a different multi-selection', () => {
    const raw = cursorFor(withFilters({ brandIds: ['b1', 'b2'] }));

    expect(() => decodeCursor(raw, withFilters({ brandIds: ['b1', 'b3'] }))).toThrow(BadRequestException);
    expect(() => decodeCursor(raw, withFilters({ brandIds: ['b1'] }))).toThrow(BadRequestException);
  });

  it('rejects a cursor when a multi-selection is added to a singular-only request', () => {
    const raw = cursorFor(withFilters({ brandId: 'b1' }));

    expect(() => decodeCursor(raw, withFilters({ brandIds: ['b1'] }))).toThrow(BadRequestException);
  });
});
