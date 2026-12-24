import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const express = app.getHttpAdapter().getInstance();
  const config = app.get(ConfigService);

  app.use(helmet());
  app.use(cookieParser());

  const authUrl = config.getOrThrow<string>('AUTH_SERVICE_URL');
  const userServiceUrl = config.getOrThrow<string>('USER_SERVICE_URL');
  const notificationUrl = config.getOrThrow<string>('NOTIFICATION_SERVICE_URL');
  const appUrl = config.getOrThrow<string>('APP_URL');
  const port = config.getOrThrow<number>('PORT');

  // Proxy auth-service routes
  const authFilter = (pathname: string) =>
    pathname.startsWith('/auth') || pathname === '/me' || pathname.startsWith('/api/docs');
  const authProxy = createProxyMiddleware({
    target: authUrl,
    changeOrigin: true,
    pathFilter: authFilter,
    on: { error: (_err: any, _req: any, res: any) => res.status(502).json({ statusCode: 502, message: 'auth-service unavailable' }) },
  });
  express.use(authProxy);

  // Proxy user-service routes
  const userFilter = (pathname: string) =>
    pathname === '/profile' || pathname.startsWith('/profile/') ||
    pathname === '/addresses' || pathname.startsWith('/addresses/') ||
    pathname === '/internal/profiles';
  const userProxy = createProxyMiddleware({
    target: userServiceUrl,
    changeOrigin: true,
    pathFilter: userFilter,
    on: { error: (_err: any, _req: any, res: any) => res.status(502).json({ statusCode: 502, message: 'user-service unavailable' }) },
  });
  express.use(userProxy);

  // Proxy notification-service routes
  const notifFilter = (pathname: string) => pathname.startsWith('/notifications');
  const notifProxy = createProxyMiddleware({
    target: notificationUrl,
    changeOrigin: true,
    pathFilter: notifFilter,
    on: { error: (_err: any, _req: any, res: any) => res.status(502).json({ statusCode: 502, message: 'notification-service unavailable' }) },
  });
  express.use(notifProxy);

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableCors({ origin: appUrl, credentials: true });

  await app.listen(port);
  console.log(`api-gateway listening on http://localhost:${port} -> auth-service ${authUrl}`);
}
void bootstrap();