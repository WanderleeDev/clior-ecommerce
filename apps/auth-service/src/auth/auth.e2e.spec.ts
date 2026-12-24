import { Test } from '@nestjs/testing';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../app/app.module';

describe('Auth (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(require('cookie-parser')());
    app.useGlobalPipes(new StandardSchemaValidationPipe({ transform: true }));
    await app.init();
    // clean DB between runs
    const prisma = moduleRef.get(require('../prisma/prisma.service').PrismaService);
    await prisma.refreshSession.deleteMany();
    await prisma.revokedRefreshFamily.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers a new user', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/sign-up')
      .send({ email: 'a@test.com', password: 'password123', name: 'Ana' })
      .expect(201);
    expect(res.body.email).toBe('a@test.com');
    expect(res.body.id).toBeDefined();
  });

  it('rejects duplicate registration', async () => {
    await request(app.getHttpServer())
      .post('/auth/sign-up')
      .send({ email: 'dup@test.com', password: 'password123' })
      .expect(201);
    await request(app.getHttpServer())
      .post('/auth/sign-up')
      .send({ email: 'dup@test.com', password: 'password123' })
      .expect(409);
  });

  it('issues access token and sets refresh cookie on login', async () => {
    await request(app.getHttpServer())
      .post('/auth/sign-up')
      .send({ email: 'login@test.com', password: 'password123' });
    const res = await request(app.getHttpServer())
      .post('/auth/sign-in')
      .send({ email: 'login@test.com', password: 'password123' })
      .expect(200);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.expiresIn).toBeGreaterThan(0);
    expect(res.body.refreshToken).toBeUndefined();
    const cookies = res.headers['set-cookie'] as string[] | string | undefined;
    const cookieStr = Array.isArray(cookies) ? cookies.join(';') : (cookies ?? '');
    expect(cookieStr).toContain('refresh_token=');
    expect(cookieStr).toContain('HttpOnly');
  });

  it('rejects invalid login', async () => {
    await request(app.getHttpServer())
      .post('/auth/sign-in')
      .send({ email: 'nope@test.com', password: 'wrong' })
      .expect(401);
  });

  it('returns current user on /me with bearer token', async () => {
    await request(app.getHttpServer())
      .post('/auth/sign-up')
      .send({ email: 'me@test.com', password: 'password123' });
    const login = await request(app.getHttpServer())
      .post('/auth/sign-in')
      .send({ email: 'me@test.com', password: 'password123' });
    const res = await request(app.getHttpServer())
      .get('/me')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200);
    expect(res.body.email).toBe('me@test.com');
  });

  it('refreshes tokens via cookie', async () => {
    await request(app.getHttpServer()).post('/auth/sign-up').send({ email: 'refresh@test.com', password: 'password123' });
    const login = await request(app.getHttpServer()).post('/auth/sign-in').send({ email: 'refresh@test.com', password: 'password123' }).expect(200);
    const cookie = (login.headers['set-cookie'] as unknown as string[])[0].split(';')[0];
    const res = await request(app.getHttpServer()).post('/auth/token/refresh').set('Cookie', cookie).expect(200);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.accessToken).not.toBe(login.body.accessToken);
  });

  it('revokes refresh token on logout and clears cookie', async () => {
    await request(app.getHttpServer()).post('/auth/sign-up').send({ email: 'logout@test.com', password: 'password123' });
    const login = await request(app.getHttpServer()).post('/auth/sign-in').send({ email: 'logout@test.com', password: 'password123' }).expect(200);
    const cookie = (login.headers['set-cookie'] as unknown as string[])[0].split(';')[0];
    const res = await request(app.getHttpServer()).post('/auth/logout').set('Cookie', cookie).expect(204);
    const setCookie = res.headers['set-cookie'] as string[] | string | undefined;
    const cleared = Array.isArray(setCookie) ? setCookie.join(';') : (setCookie ?? '');
    expect(cleared).toContain('refresh_token=;');
    // subsequent refresh with old cookie should fail
    await request(app.getHttpServer()).post('/auth/token/refresh').set('Cookie', cookie).expect(401);
  });
});