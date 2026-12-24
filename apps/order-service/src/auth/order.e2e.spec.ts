import { Test } from '@nestjs/testing';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../app/app.module';

describe('Order + Cart (e2e)', () => {
  let app: INestApplication;
  let jwt: JwtService;

  beforeAll(async () => {
    process.env.CATALOG_MOCK = 'true';
    process.env.NODE_ENV = 'test';
    const m = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = m.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new StandardSchemaValidationPipe({ transform: true }));
    await app.init();
    jwt = new JwtService({ secret: process.env.JWT_SECRET, signOptions: { issuer: 'http://localhost:3001', audience: 'clior-app', expiresIn: '15m' } });
    const prisma = m.get(require('../prisma/prisma.service').PrismaService);
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.cartItem.deleteMany();
    await prisma.cart.deleteMany();
  });
  afterAll(async () => { await app.close(); });

  const token = (sub = 'u1') => jwt.sign({ sub });

  it('GET /health -> 200', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.body.service).toBe('order-service');
  });

  it('cart without token -> 401', async () => {
    await request(app.getHttpServer()).get('/cart').expect(401);
  });

  it('add item -> 201 and cart has snapshot', async () => {
    const res = await request(app.getHttpServer())
      .post('/cart/items')
      .set('Authorization', `Bearer ${token()}`)
      .send({ productId: 'prod-abc', qty: 2 })
      .expect(201);
    expect(res.body.items.length).toBe(1);
    expect(res.body.items[0].qty).toBe(2);
    expect(res.body.items[0].unitPriceCents).toBeGreaterThan(0);
  });

  it('add same product merges qty', async () => {
    const res = await request(app.getHttpServer())
      .post('/cart/items')
      .set('Authorization', `Bearer ${token()}`)
      .send({ productId: 'prod-abc', qty: 1 })
      .expect(201);
    const item = res.body.items.find((i: any) => i.productId === 'prod-abc');
    expect(item.qty).toBe(3);
    expect(res.body.items.length).toBe(1);
  });

  it('update qty and remove item', async () => {
    let cart = await request(app.getHttpServer()).get('/cart').set('Authorization', `Bearer ${token()}`).expect(200);
    const itemId = cart.body.items[0].id;
    const upd = await request(app.getHttpServer())
      .patch(`/cart/items/${itemId}`)
      .set('Authorization', `Bearer ${token()}`)
      .send({ qty: 5 })
      .expect(200);
    expect(upd.body.items[0].qty).toBe(5);

    await request(app.getHttpServer())
      .delete(`/cart/items/${itemId}`)
      .set('Authorization', `Bearer ${token()}`)
      .expect(200);
    cart = await request(app.getHttpServer()).get('/cart').set('Authorization', `Bearer ${token()}`).expect(200);
    expect(cart.body.items.length).toBe(0);
  });

  it('checkout empty cart -> 400', async () => {
    await request(app.getHttpServer())
      .post('/orders/checkout')
      .set('Authorization', `Bearer ${token()}`)
      .send({})
      .expect(400);
  });

  it('checkout with items -> 201 pending, total correct, cart cleared', async () => {
    await request(app.getHttpServer())
      .post('/cart/items')
      .set('Authorization', `Bearer ${token()}`)
      .send({ productId: 'prod-xyz', qty: 2 })
      .expect(201);

    const res = await request(app.getHttpServer())
      .post('/orders/checkout')
      .set('Authorization', `Bearer ${token()}`)
      .send({ addressSnapshot: { line1: 'Calle 1', city: 'Lima' }, idempotencyKey: 'idem-1' })
      .expect(201);

    expect(res.body.status).toBe('pending');
    expect(res.body.items.length).toBe(1);
    expect(res.body.items[0].qty).toBe(2);
    expect(res.body.totalCents).toBe(res.body.items[0].unitPriceCents * 2);

    const cart = await request(app.getHttpServer()).get('/cart').set('Authorization', `Bearer ${token()}`).expect(200);
    expect(cart.body.items.length).toBe(0);
  });

  it('idempotent checkout with same key returns same order', async () => {
    // cart is empty now; idempotency key short-circuits before empty check
    const res = await request(app.getHttpServer())
      .post('/orders/checkout')
      .set('Authorization', `Bearer ${token()}`)
      .send({ idempotencyKey: 'idem-1' })
      .expect(201);
    expect(res.body.idempotencyKey).toBe('idem-1');
  });

  it('list orders and get detail; other user -> 404', async () => {
    const list = await request(app.getHttpServer()).get('/orders').set('Authorization', `Bearer ${token()}`).expect(200);
    expect(list.body.length).toBeGreaterThanOrEqual(1);
    const id = list.body[0].id;
    await request(app.getHttpServer()).get(`/orders/${id}`).set('Authorization', `Bearer ${token()}`).expect(200);
    await request(app.getHttpServer()).get(`/orders/${id}`).set('Authorization', `Bearer ${token('u2')}`).expect(404);
  });

  it('invalid add payload -> 400', async () => {
    await request(app.getHttpServer())
      .post('/cart/items')
      .set('Authorization', `Bearer ${token()}`)
      .send({ productId: 'p', qty: 0 })
      .expect(400);
  });
});