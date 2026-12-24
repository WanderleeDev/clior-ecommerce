import * as fs from 'node:fs';
import * as path from 'node:path';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as dotenv from 'dotenv';

dotenv.config();

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function hash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

interface DataProduct {
  sku: string;
  category: string;
  brand: string;
  name: string;
  images: { slot: string; file: string; description?: string }[];
}

interface CdnImage {
  sku: string;
  slot: string;
  file: string;
  url: string;
}

async function main() {
  const cdnManifestPath = path.resolve(__dirname, '../manifest.json');
  const dataManifestPath = path.resolve(__dirname, '../../../data/image-index/manifest.json');

  const cdnManifest = JSON.parse(fs.readFileSync(cdnManifestPath, 'utf8'));
  const dataManifest = JSON.parse(fs.readFileSync(dataManifestPath, 'utf8'));

  const cdnImages: CdnImage[] = cdnManifest.images ?? [];
  const dataProducts: DataProduct[] = dataManifest.products ?? [];

  // file -> url lookup per sku
  const urlBySkuFile = new Map<string, string>();
  for (const img of cdnImages) {
    urlBySkuFile.set(`${img.sku}/${img.file}`, img.url);
  }

  console.log(`Seeding ${dataProducts.length} products, ${cdnImages.length} CDN images...`);

  // Categories
  const categoryNames = [...new Set(dataProducts.map((p) => p.category))];
  const categoryIdByName = new Map<string, string>();
  for (const name of categoryNames) {
    const slug = slugify(name);
    const cat = await prisma.category.upsert({
      where: { slug },
      update: { name },
      create: { name, slug },
    });
    categoryIdByName.set(name, cat.id);
  }
  console.log(`  ${categoryNames.length} categories`);

  // Brands
  const brandNames = [...new Set(dataProducts.map((p) => p.brand))];
  const brandIdByName = new Map<string, string>();
  for (const name of brandNames) {
    const slug = slugify(name);
    const brand = await prisma.brand.upsert({
      where: { slug },
      update: { name },
      create: { name, slug },
    });
    brandIdByName.set(name, brand.id);
  }
  console.log(`  ${brandNames.length} brands`);

  // Products + images
  let count = 0;
  for (const p of dataProducts) {
    const h = hash(p.sku);
    const priceCents = 1000 + (h % 19000); // S/ 10.00 - S/ 200.00
    const stock = h % 51; // 0-50
    const categoryId = categoryIdByName.get(p.category) ?? null;
    const brandId = brandIdByName.get(p.brand) ?? null;

    const images = p.images.map((img, idx) => {
      const url = urlBySkuFile.get(`${p.sku}/${img.file}`) ?? null;
      return {
        sku: p.sku,
        slot: img.slot,
        file: img.file,
        url: url ?? `https://media.wanderlee.site/images/products/${p.sku}/${img.file}`,
        alt: img.description ?? `${p.name} - ${img.slot}`,
        position: idx,
      };
    });

    await prisma.product.upsert({
      where: { sku: p.sku },
      create: {
        sku: p.sku,
        name: p.name,
        description: images[0]?.alt ?? null,
        priceCents,
        stock,
        brand: p.brand,
        categoryId,
        brandId,
        images: { create: images },
      },
      update: {
        name: p.name,
        description: images[0]?.alt ?? null,
        priceCents,
        stock,
        brand: p.brand,
        categoryId,
        brandId,
        images: {
          deleteMany: {},
          create: images,
        },
      },
    });
    count++;
    if (count % 100 === 0) console.log(`  ...${count}/${dataProducts.length}`);
  }

  console.log(`Done. ${count} products seeded.`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });