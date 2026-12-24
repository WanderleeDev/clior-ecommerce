import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from './app/app.module';
import { PrismaService } from './prisma/prisma.service';

describe('Review e2e', () => {
  let app: INestApplication;
  let jwt: JwtService;
  let prisma: PrismaService;
  const token = (sub = 'u1') =>
    jwt.sign({ sub }, { issuer: 'http://localhost:3001', audience: 'clior-app' });

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new StandardSchemaValidationPipe({ transform: true }));
    await app.init();
    jwt = new JwtService({
      secret: process.env.JWT_SECRET ?? 'dev-secret-at-least-32-chars-long!!',
      signOptions: { issuer: 'http://localhost:3001', audience: 'clior-app', expiresIn: '15m' },
    });
    prisma = app.get(PrismaService);
    await prisma.review.deleteMany({ where: { productId: { startsWith: 'prod-test' } } });
  });

  afterAll(async () => {
    await prisma.review.deleteMany({ where: { productId: { startsWith: 'prod-test' } } });
    await app.close();
  });

  it('GET /health -> 200', async () => {
    const res = await request(app.getHttpServer()).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.service).toBe('review-service');
  });

  it('lists reviews publicly (empty initially)', async () => {
    const res = await request(app.getHttpServer()).get('/reviews?productId=prod-test-1');
    expect(res.status).toBe(200);
    expect(res.body.items).toEqual([]);
    expect(res.body.summary.count).toBe(0);
  });

  it('POST /reviews without token -> 401', async () => {
    const res = await request(app.getHttpServer())
      .post('/reviews')
      .send({ productId: 'prod-test-1', rating: 5 });
    expect(res.status).toBe(401);
  });

  it('creates a review with token -> 201', async () => {
    const res = await request(app.getHttpServer())
      .post('/reviews')
      .set('Authorization', `Bearer ${token('u1')}`)
      .send({ productId: 'prod-test-1', rating: 5, title: 'Excelente', comment: 'Muy bueno' });
    expect(res.status).toBe(201);
    expect(res.body.rating).toBe(5);
    expect(res.body.userId).toBe('u1');
    expect(res.body.verifiedPurchase).toBe(false);
  });

  it('lists the review and summary -> avg 5, count 1', async () => {
    const res = await request(app.getHttpServer()).get('/reviews?productId=prod-test-1');
    expect(res.status).toBe(200);
    expect(res.body.summary.count).toBe(1);
    expect(res.body.summary.averageRating).toBe(5);
    expect(res.body.items).toHaveLength(1);
  });

  it('duplicate review (same user+product) -> 409', async () => {
    const res = await request(app.getHttpServer())
      .post('/reviews')
      .set('Authorization', `Bearer ${token('u1')}`)
      .send({ productId: 'prod-test-1', rating: 4 });
    expect(res.status).toBe(409);
  });

  it('invalid rating (6) -> 400', async () => {
    const res = await request(app.getHttpServer())
      .post('/reviews')
      .set('Authorization', `Bearer ${token('u2')}`)
      .send({ productId: 'prod-test-2', rating: 6 });
    expect(res.status).toBe(400);
  });

  it('second user reviews another product -> summary isolated by product', async () => {
    const res = await request(app.getHttpServer())
      .post('/reviews')
      .set('Authorization', `Bearer ${token('u2')}`)
      .send({ productId: 'prod-test-2', rating: 3 });
    expect(res.status).toBe(201);

    const r1 = await request(app.getHttpServer()).get('/reviews?productId=prod-test-1');
    const r2 = await request(app.getHttpServer()).get('/reviews?productId=prod-test-2');
    expect(r1.body.summary.count).toBe(1);
    expect(r2.body.summary.count).toBe(1);
    expect(r2.body.summary.averageRating).toBe(3);
  });

  it('verifies purchase and stores snapshots via external clients', async () => {
    const res = await request(app.getHttpServer())
      .post('/reviews')
      .set('Authorization', `Bearer ${token('u3')}`)
      .send({ productId: 'prod-test-verified-1', rating: 4, comment: 'Lo compré y lo reseño' });
    expect(res.status).toBe(201);
    expect(res.body.verifiedPurchase).toBe(true);
    expect(res.body.orderId).toBe('order-verified-1');
    expect(res.body.productName).toContain('prod-test-verified-1');
    expect(res.body.userName).toContain('u3');
  });
});
