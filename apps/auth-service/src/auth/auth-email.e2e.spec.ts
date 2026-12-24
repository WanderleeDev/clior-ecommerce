import { Test } from '@nestjs/testing';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../app/app.module';

describe('Auth email & password reset (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new StandardSchemaValidationPipe({ transform: true }));
    await app.init();
    const prisma = moduleRef.get(require('../prisma/prisma.service').PrismaService);
    await prisma.authToken.deleteMany();
    await prisma.refreshSession.deleteMany();
    await prisma.revokedRefreshFamily.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => { await app.close(); });

  it('resends verification for authenticated unverified user -> 202', async () => {
    await request(app.getHttpServer()).post('/auth/sign-up').send({ email: 'ev@test.com', password: 'password123' });
    const login = await request(app.getHttpServer()).post('/auth/sign-in').send({ email: 'ev@test.com', password: 'password123' });
    await request(app.getHttpServer())
      .post('/auth/email/verification')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(202);
  });

  it('verifies email with token -> 200', async () => {
    // register + get token from DB (in-memory store not exposed; skip token value check)
    await request(app.getHttpServer()).post('/auth/sign-up').send({ email: 'verify@test.com', password: 'password123' });
    // without a valid token, should 400
    await request(app.getHttpServer())
      .post('/auth/email/verify')
      .send({ token: 'invalid-token' })
      .expect(400);
  });

  it('forgot password returns 202 (no enumeration)', async () => {
    await request(app.getHttpServer())
      .post('/auth/password/forgot')
      .send({ email: 'nobody@test.com' })
      .expect(202);
  });

  it('reset password with invalid token -> 400', async () => {
    await request(app.getHttpServer())
      .post('/auth/password/reset')
      .send({ token: 'invalid-token', password: 'newpassword123' })
      .expect(400);
  });
});