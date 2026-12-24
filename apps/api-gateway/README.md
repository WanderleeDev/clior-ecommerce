# api-gateway

Punto de entrada único del sistema de microservicios. Reverse proxy con CORS, helmet, rate limiting y agregación de Swagger.

- **Puerto:** `4000`
- **Base de datos:** ninguna
- **Swagger:** `http://localhost:4000/api/docs` (proxy a auth-service)

## Ruteo

| Path | Destino |
|---|---|
| `/auth/*`, `/me`, `/api/docs*` | auth-service (`:3001`) |
| `/profile`, `/addresses/*`, `/internal/profiles` | user-service (`:3002`) |
| `/notifications/*` | notification-service (`:3003`) |
| `/payments/*` | payment-service (`:3008` dev / `:3004` prod) |
| `/subscriptions/*`, `/tiers` | subscription-service (`:3005`) |
| `/health` | local |

## Variables de entorno

Ver `.env.example`.

| Variable | Dev | Prod | Descripción |
|---|---|---|---|
| `PORT` | `4000` | `4000` | Puerto. |
| `AUTH_SERVICE_URL` | `http://localhost:3001` | URL interna | auth-service. |
| `USER_SERVICE_URL` | `http://localhost:3002` | URL interna | user-service. |
| `NOTIFICATION_SERVICE_URL` | `http://localhost:3003` | URL interna | notification-service. |
| `PAYMENT_SERVICE_URL` | `http://localhost:3008` | `http://payment-service:3004` | payment-service. |
| `SUBSCRIPTION_SERVICE_URL` | `http://localhost:3005` | `http://subscription-service:3005` | subscription-service. |
| `APP_URL` | `http://localhost:4200` | URL frontend | CORS origin. |

## Notas

- Proxy transparente vía `http-proxy-middleware`.
- Cookies (`refresh_token`) fluyen a través del proxy.
- Rate limiting global: 60 req/min por IP (ThrottlerModule).
- En prod, las URLs de servicios son nombres de red internos (docker/k8s), no localhost.

## Comandos

```bash
pnpm install
pnpm build
pnpm start:dev
```

## Tests

1 e2e: `GET /health` → 200.
