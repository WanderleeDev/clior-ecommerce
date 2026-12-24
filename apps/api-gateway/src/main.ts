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
  const paymentUrl = config.getOrThrow<string>('PAYMENT_SERVICE_URL');
  const subscriptionUrl = config.getOrThrow<string>('SUBSCRIPTION_SERVICE_URL');
  const catalogUrl = config.getOrThrow<string>('CATALOG_SERVICE_URL');
  const reviewUrl = config.getOrThrow<string>('REVIEW_SERVICE_URL');
  const orderUrl = config.getOrThrow<string>('ORDER_SERVICE_URL');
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

  // Proxy payment-service routes
  const paymentFilter = (pathname: string) => pathname.startsWith('/payments');
  const paymentProxy = createProxyMiddleware({
    target: paymentUrl,
    changeOrigin: true,
    pathFilter: paymentFilter,
    on: { error: (_err: any, _req: any, res: any) => res.status(502).json({ statusCode: 502, message: 'payment-service unavailable' }) },
  });
  express.use(paymentProxy);

  // Proxy subscription-service routes (tiers + subscriptions + Polar webhook)
  const subscriptionFilter = (pathname: string) =>
    pathname.startsWith('/subscriptions') || pathname === '/tiers';
  const subscriptionProxy = createProxyMiddleware({
    target: subscriptionUrl,
    changeOrigin: true,
    pathFilter: subscriptionFilter,
    on: { error: (_err: any, _req: any, res: any) => res.status(502).json({ statusCode: 502, message: 'subscription-service unavailable' }) },
  });
  express.use(subscriptionProxy);

  // Proxy catalog-service routes (public read: products, brands, categories)
  const catalogFilter = (pathname: string) =>
    pathname.startsWith('/products') || pathname === '/brands' || pathname.startsWith('/brands/') ||
    pathname === '/categories' || pathname.startsWith('/categories/');
  const catalogProxy = createProxyMiddleware({
    target: catalogUrl,
    changeOrigin: true,
    pathFilter: catalogFilter,
    on: { error: (_err: any, _req: any, res: any) => res.status(502).json({ statusCode: 502, message: 'catalog-service unavailable' }) },
  });
  express.use(catalogProxy);

  // Proxy order-service routes (cart + checkout orders)
  const orderFilter = (pathname: string) =>
    pathname.startsWith('/cart') || pathname.startsWith('/orders');
  const orderProxy = createProxyMiddleware({
    target: orderUrl,
    changeOrigin: true,
    pathFilter: orderFilter,
    on: { error: (_err: any, _req: any, res: any) => res.status(502).json({ statusCode: 502, message: 'order-service unavailable' }) },
  });
  express.use(orderProxy);

  // Proxy review-service routes
  const reviewProxy = createProxyMiddleware({
    target: reviewUrl,
    changeOrigin: true,
    pathFilter: (pathname: string) => pathname.startsWith('/reviews'),
    on: { error: (_err: any, _req: any, res: any) => res.status(502).json({ statusCode: 502, message: 'review-service unavailable' }) },
  });
  express.use(reviewProxy);

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableCors({ origin: appUrl, credentials: true });

  await app.listen(port);
  console.log(`api-gateway listening on http://localhost:${port} -> auth-service ${authUrl}`);
}
void bootstrap();