# payment-service

Microservicio de pagos únicos de pedidos. Maneja intents de pago, webhooks del proveedor y estados de pago.

- **Puerto dev:** `3008` (3004/3006 ocupados en esta máquina)
- **Puerto prod:** `3004` (recomendado)
- **Base de datos:** `payments_db` (Postgres, puerto 5434 en dev)
- **Swagger:** `http://localhost:3008/api/docs`

## Endpoints

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| POST | `/payments/intents` | Bearer | Crea intent de pago para un orderId + amountCents. |
| POST | `/payments/webhook` | Pública (firma) | Webhook del proveedor. Idempotente. |
| GET | `/payments/:id` | Bearer | Estado de un pago. |
| GET | `/health` | Pública | Liveness. |

## Variables de entorno

Ver `.env.example`. Dev values en `.env` (gitignored).

| Variable | Dev | Prod | Descripción |
|---|---|---|---|
| `DATABASE_URL` | `postgresql://clior:clior@localhost:5434/payments_db` | URL de Postgres prod | Conexión Prisma. |
| `JWT_SECRET` | `dev-secret-at-least-32-chars-long!!` | Secreto largo y único (≥32 chars) | Debe coincidir con auth-service para verificar JWT. |
| `PORT` | `3008` | `3004` | Puerto HTTP. |
| `NODE_ENV` | `development` | `production` | Entorno. |
| `PAYMENT_PROVIDER` | `mock` | `culqi` | Proveedor activo: `mock` \| `culqi` \| `mercadopago`. |
| `CULQI_SECRET_KEY` | vacío | `sk_live_...` | Llave secreta de Culqi. |
| `CULQI_PUBLIC_KEY` | vacío | `pk_live_...` | Llave pública de Culqi (frontend). |
| `CULQI_WEBHOOK_SECRET` | vacío | secreto del dashboard | Firma HMAC de webhooks. |
| `APP_URL` | `http://localhost:4200` | URL del frontend | CORS/links. |

## Proveedor de pagos

- **MockPaymentAdapter** (`PAYMENT_PROVIDER=mock`): simula intent + webhook. Sin llaves ni RUC. Para desarrollo y tests.
- **CulqiAdapter** (`PAYMENT_PROVIDER=culqi`): API real de Culqi v2 (`POST /v2/charges`). Requiere llaves y, para producción, RUC + cuenta comercial.

### Credenciales de Culqi

- Panel: https://culqipanel.culqi.com/
- Afiliación: https://afiliate.culqi.com/culqionline/afiliacion
- Llaves de prueba: dashboard → Desarrollo → API Keys (`sk_test_...`, `pk_test_...`).
- Producción: requiere RUC y verificación comercial; llaves `sk_live_...`.

## Comandos

```bash
pnpm install
pnpm prisma:generate
pnpm prisma db push
pnpm test
pnpm build
pnpm start:dev   # nest start --watch
```

## Tests

7 e2e: health, 401 sin token, crear intent, idempotencia, payload inválido, webhook capturado + duplicado, GET by id.
