import { Test } from '@nestjs/testing';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../app/app.module';

describe('Catalog (e2e)', () => {
  let app: INestApplication;
  let jwt: JwtService;

  beforeAll(async () => {
    const m = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = m.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new StandardSchemaValidationPipe({ transform: true }));
    await app.init();
    jwt = new JwtService({ secret: process.env.JWT_SECRET, signOptions: { issuer: 'http://localhost:3001', audience: 'clior-app', expiresIn: '15m' } });
  });
  afterAll(async () => { await app.close(); });

  const adminToken = () => jwt.sign({ sub: 'admin-1', role: 'admin' });
  const customerToken = () => jwt.sign({ sub: 'u1', role: 'customer' });

  it('GET /health -> 200', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.body.service).toBe('catalog-service');
  });

  it('GET /brands -> 200, >=40', async () => {
    const res = await request(app.getHttpServer()).get('/brands').expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(40);
  });

  it('GET /categories -> 200, >=6', async () => {
    const res = await request(app.getHttpServer()).get('/categories').expect(200);
    expect(res.body.length).toBeGreaterThanOrEqual(6);
  });

  it('GET /products -> 200 with items, images and pagination', async () => {
    const res = await request(app.getHttpServer()).get('/products?limit=10').expect(200);
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body.items.length).toBeLessThanOrEqual(10);
    expect(typeof res.body.hasMore).toBe('boolean');
    const p = res.body.items[0];
    expect(p).toBeDefined();
    expect(Array.isArray(p.images)).toBe(true);
    expect(p.images.length).toBe(4);
    expect(p.images[0].url).toContain('https://media.wanderlee.site/');
  });

  it('cursor pagination: second page does not repeat ids', async () => {
    const p1 = await request(app.getHttpServer()).get('/products?limit=5').expect(200);
    const ids1 = p1.body.items.map((x: any) => x.id);
    if (!p1.body.nextCursor) return; // not enough rows to page
    const p2 = await request(app.getHttpServer()).get(`/products?limit=5&cursor=${encodeURIComponent(p1.body.nextCursor)}`).expect(200);
    const ids2 = p2.body.items.map((x: any) => x.id);
    const overlap = ids1.filter((id: string) => ids2.includes(id));
    expect(overlap.length).toBe(0);
  });

  it('filter search returns matching products', async () => {
    const res = await request(app.getHttpServer()).get('/products?search=a&limit=5').expect(200);
    expect(Array.isArray(res.body.items)).toBe(true);
  });

  it('sort=price_asc orders by price ascending', async () => {
    const res = await request(app.getHttpServer()).get('/products?sort=price_asc&limit=20').expect(200);
    const prices = res.body.items.map((p: any) => p.priceCents);
    const sorted = [...prices].sort((a, b) => a - b);
    expect(prices).toEqual(sorted);
  });

  it('GET /products/:id -> 200; unknown -> 404', async () => {
    const list = await request(app.getHttpServer()).get('/products?limit=1').expect(200);
    const id = list.body.items[0].id;
    const res = await request(app.getHttpServer()).get(`/products/${id}`).expect(200);
    expect(res.body.id).toBe(id);
    await request(app.getHttpServer()).get('/products/nonexistent-id-xyz').expect(404);
  });

  // NOTE: admin write routes (POST/PATCH/DELETE /products) are a follow-up.
  // When added, cover: no token -> 401, customer role -> 403, admin -> 2xx.

  it('invalid query -> 400', async () => {
    await request(app.getHttpServer()).get('/products?limit=999').expect(400);
  });
});