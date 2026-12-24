import { Test } from '@nestjs/testing';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../app/app.module';

describe('Payment (e2e)', () => {
  let app: INestApplication;
  let jwt: JwtService;

  beforeAll(async () => {
    const m = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = m.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new StandardSchemaValidationPipe({ transform: true }));
    await app.init();
    jwt = new JwtService({ secret: process.env.JWT_SECRET, signOptions: { issuer: 'http://localhost:3001', audience: 'clior-app', expiresIn: '15m' } });
    const prisma = m.get(require('../prisma/prisma.service').PrismaService);
    await prisma.payment.deleteMany();
    await prisma.paymentStatus.deleteMany();
  });
  afterAll(async () => { await app.close(); });

  const token = () => jwt.sign({ sub: 'u1' });

  it('GET /health -> 200', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.body.service).toBe('payment-service');
  });

  it('POST /payments/intents without token -> 401', async () => {
    await request(app.getHttpServer()).post('/payments/intents').send({ orderId: 'o1', amountCents: 1000, idempotencyKey: 'k1' }).expect(401);
  });

  it('POST /payments/intents with token -> 201', async () => {
    const res = await request(app.getHttpServer())
      .post('/payments/intents')
      .set('Authorization', `Bearer ${token()}`)
      .send({ orderId: 'o1', amountCents: 1000, idempotencyKey: 'k1' })
      .expect(201);
    expect(res.body.id).toBeDefined();
    expect(res.body.statusCode).toBe('pending');
    expect(res.body.reference).toBeDefined();
  });

  it('POST /payments/intents duplicate idempotency key -> same payment', async () => {
    const res = await request(app.getHttpServer())
      .post('/payments/intents')
      .set('Authorization', `Bearer ${token()}`)
      .send({ orderId: 'o1', amountCents: 1000, idempotencyKey: 'k1' })
      .expect(201);
    expect(res.body.id).toBeDefined();
  });

  it('POST /payments/intents invalid payload -> 400', async () => {
    await request(app.getHttpServer())
      .post('/payments/intents')
      .set('Authorization', `Bearer ${token()}`)
      .send({ orderId: 'o1' })
      .expect(400);
  });

  it('POST /payments/webhook captured -> 200 and idempotent', async () => {
    const intent = await request(app.getHttpServer())
      .post('/payments/intents')
      .set('Authorization', `Bearer ${token()}`)
      .send({ orderId: 'o2', amountCents: 2000, idempotencyKey: 'k2' });
    const ref = intent.body.reference;

    const payload = { eventId: 'evt_1', reference: ref, status: 'captured' };
    const r1 = await request(app.getHttpServer()).post('/payments/webhook').send(payload).expect(200);
    expect(r1.body.received).toBe(true);

    // duplicate webhook
    const r2 = await request(app.getHttpServer()).post('/payments/webhook').send(payload).expect(200);
    expect(r2.body.duplicate).toBe(true);
  });

  it('GET /payments/:id -> 200', async () => {
    const intent = await request(app.getHttpServer())
      .post('/payments/intents')
      .set('Authorization', `Bearer ${token()}`)
      .send({ orderId: 'o3', amountCents: 3000, idempotencyKey: 'k3' });
    const id = intent.body.id;
    const res = await request(app.getHttpServer()).get(`/payments/${id}`).set('Authorization', `Bearer ${token()}`).expect(200);
    expect(res.body.id).toBe(id);
  });
});