import { Test } from '@nestjs/testing';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../app/app.module';

describe('Subscription (e2e)', () => {
  let app: INestApplication;
  let jwt: JwtService;

  beforeAll(async () => {
    // e2e tests exercise the handler without Polar signatures; disable verification.
    // dotenv does not override an env var already present (even empty string).
    process.env.POLAR_WEBHOOK_SECRET = '';
    const m = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = m.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new StandardSchemaValidationPipe({ transform: true }));
    await app.init();
    jwt = new JwtService({ secret: process.env.JWT_SECRET, signOptions: { issuer: 'http://localhost:3001', audience: 'clior-app', expiresIn: '15m' } });
  });
  afterAll(async () => { await app.close(); });

  const token = (sub = 'u1') => jwt.sign({ sub });

  it('GET /health -> 200', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.body.service).toBe('subscription-service');
  });

  it('GET /tiers -> 200 and lists 3 tiers', async () => {
    const res = await request(app.getHttpServer()).get('/tiers').expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(3);
    const names = res.body.map((t: any) => t.name);
    expect(names).toEqual(expect.arrayContaining(['Huella', 'Compañero', 'Manada']));
  });

  it('GET /subscriptions/me without token -> 401', async () => {
    await request(app.getHttpServer()).get('/subscriptions/me').expect(401);
  });

  it('GET /subscriptions/me with token -> 200 (null or object)', async () => {
    const res = await request(app.getHttpServer()).get('/subscriptions/me').set('Authorization', `Bearer ${token()}`).expect(200);
    expect(res.body === null || typeof res.body === 'object').toBe(true);
  });

  it('POST /subscriptions/checkout without token -> 401', async () => {
    await request(app.getHttpServer()).post('/subscriptions/checkout').send({ tierId: 'x', email: 'a@b.com' }).expect(401);
  });

  it('POST /subscriptions/checkout invalid payload -> 400', async () => {
    await request(app.getHttpServer())
      .post('/subscriptions/checkout')
      .set('Authorization', `Bearer ${token()}`)
      .send({ tierId: 'x' })
      .expect(400);
  });

  it('POST /subscriptions/webhook unknown event -> 200 received', async () => {
    const res = await request(app.getHttpServer())
      .post('/subscriptions/webhook')
      .send({ type: 'unknown.event', data: { id: 'sub_x', status: 'active' } })
      .expect(200);
    expect(res.body.received).toBe(true);
  });

  it('POST /subscriptions/webhook subscription.active -> 200 and idempotent', async () => {
    const payload = {
      type: 'subscription.active',
      data: {
        id: 'sub_test_1', customer_id: 'cust_1', product_id: null, status: 'active',
        current_period_end: new Date(Date.now() + 30 * 864e5).toISOString(), canceled_at: null,
      },
    };
    const r1 = await request(app.getHttpServer()).post('/subscriptions/webhook').send(payload).expect(200);
    expect(r1.body.received).toBe(true);
    const r2 = await request(app.getHttpServer()).post('/subscriptions/webhook').send(payload).expect(200);
    expect(r2.body.received).toBe(true);
  });
});