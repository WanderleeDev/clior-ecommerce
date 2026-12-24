import { Test } from '@nestjs/testing';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../app/app.module';

describe('Auth password change (e2e)', () => {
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

  async function signUpAndLogin(email: string, password: string) {
    await request(app.getHttpServer()).post('/auth/sign-up').send({ email, password, name: 'Test' }).expect(201);
    const login = await request(app.getHttpServer()).post('/auth/sign-in').send({ email, password }).expect(200);
    const cookie = (login.headers['set-cookie'] as unknown as string[])[0].split(';')[0];
    return { accessToken: login.body.accessToken as string, cookie };
  }

  it('rejects unauthenticated change', async () => {
    await request(app.getHttpServer())
      .post('/auth/password/change')
      .send({ currentPassword: 'Old-password1!', newPassword: 'New-password1!' })
      .expect(401);
  });

  it('rejects wrong current password', async () => {
    const { accessToken } = await signUpAndLogin('wrongcur@test.com', 'Old-password1!');
    const res = await request(app.getHttpServer())
      .post('/auth/password/change')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ currentPassword: 'bad-password', newPassword: 'New-password1!' })
      .expect(400);
    expect(res.body.message).toMatch(/current password/i);
  });

  it('changes password, allows login with new password, and revokes refresh sessions', async () => {
    const { accessToken, cookie } = await signUpAndLogin('changeok@test.com', 'Old-password1!');

    await request(app.getHttpServer())
      .post('/auth/password/change')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ currentPassword: 'Old-password1!', newPassword: 'New-password1!' })
      .expect(200);

    // old password no longer works
    await request(app.getHttpServer())
      .post('/auth/sign-in')
      .send({ email: 'changeok@test.com', password: 'Old-password1!' })
      .expect(401);

    // new password works
    await request(app.getHttpServer())
      .post('/auth/sign-in')
      .send({ email: 'changeok@test.com', password: 'New-password1!' })
      .expect(200);

    // previous refresh cookie is revoked
    await request(app.getHttpServer())
      .post('/auth/token/refresh')
      .set('Cookie', cookie)
      .expect(401);
  });

  it('rejects weak new password', async () => {
    const { accessToken } = await signUpAndLogin('weak@test.com', 'Old-password1!');
    await request(app.getHttpServer())
      .post('/auth/password/change')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ currentPassword: 'Old-password1!', newPassword: 'short' })
      .expect(400);
  });
});
