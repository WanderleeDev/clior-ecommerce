import { Test } from '@nestjs/testing';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../app/app.module';

describe('Profile (e2e)', () => {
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
    await prisma.profile.create({ data: { userId: 'u1', name: 'Ana', petType: 'dog' } });
  });
  afterAll(async () => { await app.close(); });

  function token(sub = 'u1') {
    return jwt.sign({ sub });
  }

  it('GET /profile without token -> 401', async () => {
    await request(app.getHttpServer()).get('/profile').expect(401);
  });

  it('GET /profile with token -> 200', async () => {
    const res = await request(app.getHttpServer()).get('/profile').set('Authorization', `Bearer ${token()}`).expect(200);
    expect(res.body.name).toBe('Ana');
    expect(res.body.petType).toBe('dog');
    expect(res.body.userId).toBe('u1');
  });

  it('PATCH /profile updates name and petType', async () => {
    const res = await request(app.getHttpServer())
      .patch('/profile')
      .set('Authorization', `Bearer ${token()}`)
      .send({ name: 'Ana Maria', petType: 'cat' })
      .expect(200);
    expect(res.body.name).toBe('Ana Maria');
    expect(res.body.petType).toBe('cat');
  });

  it('PATCH /profile with invalid petType -> 400', async () => {
    await request(app.getHttpServer())
      .patch('/profile')
      .set('Authorization', `Bearer ${token()}`)
      .send({ petType: 'dragon' })
      .expect(400);
  });

  it('GET /profile for non-existent user -> 404', async () => {
    await request(app.getHttpServer()).get('/profile').set('Authorization', `Bearer ${token('nope')}`).expect(404);
  });
});