import { Test } from '@nestjs/testing';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../app/app.module';

describe('Notification (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const m = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = m.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new StandardSchemaValidationPipe({ transform: true }));
    await app.init();
  });
  afterAll(async () => { await app.close(); });

  it('GET /health -> 200', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('notification-service');
  });

  it('POST /notifications/email with valid payload -> 202', async () => {
    const res = await request(app.getHttpServer())
      .post('/notifications/email')
      .send({ to: 'delivered@resend.dev', templateId: '9f45b70e-166b-434f-8a08-a4646b6b1c6f', variables: { first_name: 'Test', verification_link: 'https://example.com/verify?token=abc', expiration_time: '24 horas', support_email: 'soporte@clior.dev', website_url: 'https://clior.dev' } })
      .expect(202);
    expect(res.body.accepted).toBe(true);
  });

  it('POST /notifications/email with invalid email -> 400', async () => {
    await request(app.getHttpServer())
      .post('/notifications/email')
      .send({ to: 'not-an-email', templateId: 'abc' })
      .expect(400);
  });

  it('POST /notifications/email missing templateId -> 400', async () => {
    await request(app.getHttpServer())
      .post('/notifications/email')
      .send({ to: 'delivered@resend.dev' })
      .expect(400);
  });
});