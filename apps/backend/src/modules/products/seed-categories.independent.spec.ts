import * as fs from 'node:fs';
import * as path from 'node:path';

const source = fs.readFileSync(path.resolve(__dirname, '../../../prisma/seed.ts'), 'utf8');

describe('US-020 S1 seed (independent probe)', () => {
  it('has exactly the ten pet categories with stable, suffix-free slugs', () => {
    const block = source.match(/const PET_CATEGORIES = \[([\s\S]*?)\] as const;/)![1];
    const rows = [...block.matchAll(/name: '([^']+)', slug: '([^']+)'/g)].map((m) => [m[1], m[2]]);
    expect(rows).toEqual([
      ['Perros','perros'],['Gatos','gatos'],['Alimento','alimento'],['Snacks','snacks'],
      ['Juguetes','juguetes'],['Higiene','higiene'],['Descanso','descanso'],['Paseo','paseo'],
      ['Accesorios','accesorios'],['Packs Ahorro','packs-ahorro'],
    ]);
    rows.forEach(([, slug]) => expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/));
  });
  it('no longer uses faker departments or numeric slug suffixes', () => {
    expect(source).not.toContain('faker.commerce.department()');
    expect(source).not.toContain('-${i}');
  });
});
