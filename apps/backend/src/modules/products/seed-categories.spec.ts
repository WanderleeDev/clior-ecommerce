import * as fs from 'node:fs';
import * as path from 'node:path';

const PET_CATEGORIES = [
  ['Perros', 'perros'],
  ['Gatos', 'gatos'],
  ['Alimento', 'alimento'],
  ['Snacks', 'snacks'],
  ['Juguetes', 'juguetes'],
  ['Higiene', 'higiene'],
  ['Descanso', 'descanso'],
  ['Paseo', 'paseo'],
  ['Accesorios', 'accesorios'],
  ['Packs Ahorro', 'packs-ahorro'],
] as const;

const seedSource = fs.readFileSync(path.resolve(__dirname, '../../../prisma/seed.ts'), 'utf8');

describe('US-020 S1 seed categories', () => {
  it('defines all ten explicit pet categories with stable slugs', () => {
    for (const [name, slug] of PET_CATEGORIES) {
      expect(seedSource).toContain(`name: '${name}', slug: '${slug}'`);
    }
  });

  it('no longer derives categories from faker departments or numeric suffixes', () => {
    expect(seedSource).not.toContain('faker.commerce.department()');
    expect(seedSource).not.toContain('-${i}');
  });
});
