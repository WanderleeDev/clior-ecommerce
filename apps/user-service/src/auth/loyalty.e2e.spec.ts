import { Test } from '@nestjs/testing';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../app/app.module';

describe('Loyalty / Puntos Huella (e2e)', () => {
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
    await prisma.loyaltyTransaction.deleteMany();
    await prisma.loyaltyAccount.deleteMany();
  });
  afterAll(async () => { await app.close(); });

  const token = (sub = 'u1') => jwt.sign({ sub });

  it('GET /loyalty without token -> 401', async () => {
    await request(app.getHttpServer()).get('/loyalty').expect(401);
  });

  it('GET /loyalty with token -> 200, balance 0', async () => {
    const res = await request(app.getHttpServer()).get('/loyalty').set('Authorization', `Bearer ${token()}`).expect(200);
    expect(res.body.balance).toBe(0);
  });

  it('internal earn with tier multiplier credits points', async () => {
    // Compañero tier => 2x multiplier; base 100 -> 200 points
    await request(app.getHttpServer())
      .post('/internal/loyalty/earn')
      .send({ userId: 'u1', basePoints: 100, tier: 'Compañero', orderId: 'ord_1' })
      .expect(201);

    const res = await request(app.getHttpServer()).get('/loyalty').set('Authorization', `Bearer ${token()}`).expect(200);
    expect(res.body.balance).toBe(200);
  });

  it('GET /loyalty/transactions lists earn entry', async () => {
    const res = await request(app.getHttpServer()).get('/loyalty/transactions').set('Authorization', `Bearer ${token()}`).expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
    expect(res.body[0].type).toBe('earn');
  });

  it('POST /loyalty/redeem valid -> deducts points', async () => {
    const res = await request(app.getHttpServer())
      .post('/loyalty/redeem')
      .set('Authorization', `Bearer ${token()}`)
      .send({ points: 50 })
      .expect(200);
    expect(res.body.balance).toBe(150);
  });

  it('POST /loyalty/redeem more than balance -> 400', async () => {
    await request(app.getHttpServer())
      .post('/loyalty/redeem')
      .set('Authorization', `Bearer ${token()}`)
      .send({ points: 99999 })
      .expect(400);
  });

  it('POST /loyalty/redeem invalid payload -> 400', async () => {
    await request(app.getHttpServer())
      .post('/loyalty/redeem')
      .set('Authorization', `Bearer ${token()}`)
      .send({ points: -5 })
      .expect(400);
  });
});