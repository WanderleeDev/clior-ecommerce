# subscription-service

Microservicio de membresías recurrentes (tiers Huella) con integración a Polar.

- **Puerto:** `3005`
- **Base de datos:** `subscriptions_db` (Postgres, puerto 5434 en dev)
- **Swagger:** `http://localhost:3005/api/docs`

## Tiers

| Tier | Precio | Puntos | Descuento | Envío |
|---|---|---|---|---|
| Huella | S/ 10/mes | 1.5× | 3% alimento | > S/ 50 |
| Compañero | S/ 20/mes | 2× | 7% todo | > S/ 30 |
| Manada | S/ 50/mes | 3× | 12% todo | Gratis |

## Endpoints

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/tiers` | Pública | Lista tiers. |
| GET | `/subscriptions/me` | Bearer | Suscripción activa del usuario. |
| POST | `/subscriptions/checkout` | Bearer | Crea checkout en Polar. |
| POST | `/subscriptions/cancel` | Bearer | Cancela suscripción. |
| POST | `/subscriptions/webhook` | Pública (firma) | Webhook de Polar (idempotente). |
| GET | `/health` | Pública | Liveness. |

## Variables de entorno

Ver `.env.example`.

| Variable | Dev | Prod | Descripción |
|---|---|---|---|
| `DATABASE_URL` | `postgresql://clior:clior@localhost:5434/subscriptions_db` | URL prod | Prisma. |
| `JWT_SECRET` | `dev-secret-at-least-32-chars-long!!` | Secreto ≥32 | Verificar JWT (compartido). |
| `PORT` | `3005` | `3005` | Puerto. |
| `POLAR_ACCESS_TOKEN` | vacío | OAT sandbox/live | Si vacío → MockPolarAdapter. |
| `POLAR_SERVER` | `sandbox` | `production` | Entorno Polar. |
| `APP_URL` | `http://localhost:4200` | URL frontend | Redirect de checkout. |

## Polar

- **MockPolarAdapter** (sin token): simula checkout y parsea webhooks. Para dev/tests.
- **PolarAdapter** (con `POLAR_ACCESS_TOKEN`): API real.
  - Sandbox: `https://sandbox-api.polar.sh` (`POLAR_SERVER=sandbox`).
  - Producción: `https://api.polar.sh` (`POLAR_SERVER=production`).
  - Checkout: `POST /v1/checkouts/` con `products`, `external_customer_id`, `customer_email`, `success_url`.
  - Webhooks: `subscription.created`, `active`, `updated`, `canceled`, `revoked`, `past_due`.
  - OAT: https://polar.sh/docs/integrate/oat

### Entorno Sandbox (desarrollo)

- Dashboard: https://sandbox.polar.sh
- API: `https://sandbox-api.polar.sh`
- Token: OAT del sandbox (`polar_oat_...`). Los tokens de producción NO sirven aquí.
- **Tarjeta de prueba (Stripe test mode, que usa Polar sandbox):**

  | Campo | Valor |
  |---|---|
  | Número | `4242 4242 4242 4242` |
  | Fecha exp. | Cualquier fecha futura (ej. `12/30`) |
  | CVC | Cualquier 3 dígitos (ej. `123`) |
  | Nombre / email / dirección | Cualquier dato válido |

  No mueve dinero real. Más tarjetas de prueba: https://docs.stripe.com/testing#cards

- Los 3 tiers ya están creados como productos recurrentes en el sandbox y sus IDs guardados en `subscription_tiers.polarProductId`.

### Pasos para Producción (live)

El sandbox y producción son entornos separados: productos, tokens y clientes no se comparten. Antes de cobrar dinero real:

1. **Cuenta live**: registrarse en https://polar.sh (entorno de producción, no sandbox). Completar verificación comercial si la piden.
2. **Token de producción**: crear OAT en el dashboard live → Settings → Access Tokens. Guardar como `POLAR_ACCESS_TOKEN` en el entorno productivo.
3. **Crear productos en live**: repetir la creación de los 3 tiers recurrentes (Huella 1000, Compañero 2000, Manada 5000 centavos PEN/mes) en el dashboard o vía API contra `https://api.polar.sh`.
4. **Actualizar IDs**: guardar los nuevos `polarProductId` en la DB de producción (`subscription_tiers`).
5. **Variables de entorno prod**:
   ```
   POLAR_SERVER=production
   POLAR_ACCESS_TOKEN=polar_oat_live_...
   DATABASE_URL=<Postgres prod>
   JWT_SECRET=<secreto largo y único>
   APP_URL=https://tu-dominio-frontend.com
   ```
6. **Webhook público**: exponer `POST /subscriptions/webhook` con URL pública (https, ej. cloudflared/dominio propio) y registrarla en el dashboard de Polar live → Webhooks, con los eventos `subscription.*`. Copiar el webhook secret si Polar lo provee y validar la firma.
7. **Probar con tarjeta real** de bajo monto y verificar que el webhook actualiza el estado de la suscripción.
8. **Facturación/impuestos**: Polar actúa como Merchant of Record para suscripciones digitales; para bienes físicos del e-commerce, la facturación local (SUNAT) y pagos de pedidos van por `payment-service` (Culqi/MercadoPago), no por Polar.

## Comandos

```bash
pnpm install
pnpm prisma:generate
pnpm prisma db push
pnpm test
pnpm build
pnpm start:dev
```

## Tests

8 e2e: health, tiers list, 401 sin token, checkout validación, webhook unknown/active + idempotencia.
