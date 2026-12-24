# review-service

Reseñas y calificaciones de productos. Microservicio NestJS + Prisma + Postgres (reviews_db), arquitectura hexagonal.

- **Puerto dev:** `3011` · **Swagger:** http://localhost:3011/api/docs · **Health:** `GET /health`

## Endpoints

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/reviews?productId=` | Pública | Reseñas + resumen (avg, count) de un producto |
| POST | `/reviews` | Bearer (cliente) | Crear reseña (1 por usuario/producto; rating 1-5) |

`verifiedPurchase` se verifica contra order-service (`POST /internal/orders/verify-purchase`) al crear la reseña; si el usuario tiene una orden pagada/enviada/completada con ese producto, se marca `true` y se guarda el `orderId`. La reseña guarda snapshots `userName`, `productName`, `productImageUrl` (vía user-service y catalog-service) para que el listado no dependa de llamadas en caliente.

Los clientes externos tienen adaptador **Http** (dev/prod) y **Mock** (tests/CI o `REVIEW_MOCK=true`), seleccionados por `NODE_ENV`/`REVIEW_MOCK`. URLs: `ORDER_SERVICE_URL`, `CATALOG_SERVICE_URL`, `USER_SERVICE_URL`.

## Reglas

- Una reseña por `(userId, productId)`; duplicado → 409.
- Rating entero 1-5, título/comentario opcionales; validación Zod (Standard Schema).
- JWT verificado con `JwtBearerProvider` (secreto compartido, issuer `http://localhost:3001`, audience `clior-app`).

## Env (`.env`)

```
DATABASE_URL=postgresql://clior:clior@localhost:5434/reviews_db
JWT_SECRET=dev-secret-at-least-32-chars-long!!
PORT=3011
NODE_ENV=development
APP_URL=http://localhost:4200
```

## Dev / Prod

- **Dev:** Postgres del `docker-compose.yml` (puerto 5434, BD `reviews_db`). `npx prisma db push`.
- **Prod:** DB propia, `NODE_ENV=production`, `JWT_SECRET` seguro (ideal ES256/JWKS), migraciones `prisma migrate deploy`.

## Tests

`8/8` e2e GREEN: health, listado público, 401 sin token, creación 201, resumen avg/count, duplicado 409, rating inválido 400, aislamiento por producto.

```bash
pnpm --filter @clior/review-service test
```

## Gateway

El api-gateway enruta `/reviews` → `http://localhost:3011` (`REVIEW_SERVICE_URL`).
