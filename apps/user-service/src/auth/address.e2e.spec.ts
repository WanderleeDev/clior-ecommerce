import { Test } from '@nestjs/testing';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../app/app.module';

describe('Address (e2e)', () => {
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
    await prisma.address.deleteMany();
    await prisma.profile.deleteMany();
    await prisma.profile.create({ data: { userId: 'u3', name: 'Ana', petType: 'dog' } });
    await prisma.profile.create({ data: { userId: 'u4', name: 'Bob' } });
  });
  afterAll(async () => { await app.close(); });

  function token(sub = 'u3') { return jwt.sign({ sub }); }

  it('GET /addresses without token -> 401', async () => {
    await request(app.getHttpServer()).get('/addresses').expect(401);
  });

  it('POST /addresses creates first as default', async () => {
    const res = await request(app.getHttpServer())
      .post('/addresses')
      .set('Authorization', `Bearer ${token()}`)
      .send({ line1: 'Calle 1', city: 'Lima', province: 'Lima', postalCode: '15001' })
      .expect(201);
    expect(res.body.isDefault).toBe(true);
  });

  it('POST /addresses second without isDefault -> not default', async () => {
    const res = await request(app.getHttpServer())
      .post('/addresses')
      .set('Authorization', `Bearer ${token()}`)
      .send({ line1: 'Calle 2', city: 'Lima', province: 'Lima', postalCode: '15002' })
      .expect(201);
    expect(res.body.isDefault).toBe(false);
  });

  it('POST /addresses with isDefault true sets new default', async () => {
    const res = await request(app.getHttpServer())
      .post('/addresses')
      .set('Authorization', `Bearer ${token()}`)
      .send({ line1: 'Calle 3', city: 'Lima', province: 'Lima', postalCode: '15003', isDefault: true })
      .expect(201);
    expect(res.body.isDefault).toBe(true);
  });

  it('GET /addresses lists only own', async () => {
    const res = await request(app.getHttpServer()).get('/addresses').set('Authorization', `Bearer ${token()}`).expect(200);
    expect(res.body.length).toBe(3);
  });

  it('PATCH /addresses/:id updates', async () => {
    const list = await request(app.getHttpServer()).get('/addresses').set('Authorization', `Bearer ${token()}`);
    const id = list.body[0].id;
    const res = await request(app.getHttpServer())
      .patch(`/addresses/${id}`)
      .set('Authorization', `Bearer ${token()}`)
      .send({ label: 'Casa' })
      .expect(200);
    expect(res.body.label).toBe('Casa');
  });

  it('PATCH /addresses/:id/default sets default', async () => {
    const list = await request(app.getHttpServer()).get('/addresses').set('Authorization', `Bearer ${token()}`);
    const id = list.body[1].id;
    const res = await request(app.getHttpServer())
      .patch(`/addresses/${id}/default`)
      .set('Authorization', `Bearer ${token()}`)
      .expect(200);
    expect(res.body.isDefault).toBe(true);
  });

  it('DELETE /addresses/:id removes', async () => {
    const list = await request(app.getHttpServer()).get('/addresses').set('Authorization', `Bearer ${token()}`);
    const id = list.body[list.body.length - 1].id;
    await request(app.getHttpServer()).delete(`/addresses/${id}`).set('Authorization', `Bearer ${token()}`).expect(204);
  });

  it('cannot access another user address -> 404', async () => {
    // create address as u2
    const res = await request(app.getHttpServer())
      .post('/addresses')
      .set('Authorization', `Bearer ${token('u4')}`)
      .send({ line1: 'Calle U2', city: 'Lima', province: 'Lima', postalCode: '15099' })
      .expect(201);
    const id = res.body.id;
    await request(app.getHttpServer()).get(`/addresses/${id}`).set('Authorization', `Bearer ${token('u3')}`).expect(404);
    await request(app.getHttpServer()).delete(`/addresses/${id}`).set('Authorization', `Bearer ${token('u3')}`).expect(404);
  });

  it('POST /addresses invalid payload -> 400', async () => {
    await request(app.getHttpServer())
      .post('/addresses')
      .set('Authorization', `Bearer ${token()}`)
      .send({ city: 'Lima' })
      .expect(400);
  });
});