# Microservices Plan — Clior E-commerce (NestJS + Nx)

> Practice-oriented migration from the current monolith (`apps/backend`) to a set of
> NestJS microservices orchestrated with Nx. Each service is a standalone NestJS app
> under `apps/` with its own `package.json` and database (database-per-service), mirroring
> the existing `apps/backend` layout so dependencies stay isolated.

## 1. Why NestJS 12 `@nestjs/authentication`

NestJS 12 ships a first-party auth package (`@nestjs/authentication`, v1.1) that
replaces most of the hand-rolled passport/JWT/refresh-session code we have today.
Key points that change our design:

- **`AuthenticationModule.forRoot()/forRootAsync()`** registers a **global guard**.
  Every route requires a signed-in user by default; opt out with `@Public()`.
- **Credential providers** register themselves from their constructor:
  - `SessionCookieProvider` (cookie sessions, `__Host-sid`, CSRF protection)
  - `JwtBearerProvider` (bearer JWT, HS256/ES256, JWKS support)
  - Providers are chained by `order`; first that returns a user wins.
- **Injectable services** replace our use cases: `SignInService`, `TokenService`,
  `EmailVerificationService`, `PasswordResetService`, `MfaService`, `PasskeyService`,
  `OidcService`.
- **Stores** are interfaces you implement (`SessionStore`, `RefreshTokenStore`,
  `MfaStore`, `EmailTokenStore`, `PasswordResetTokenStore`, `PasskeyStore`, ...).
  State lives in your DB; the package ships tests to validate your store.
  `InMemoryStore` is fine for dev/practice.
- **Handlers** register themselves: `EmailVerificationHandler`, `PasswordResetHandler`,
  `OidcAccountResolver`, `PasskeyHandler`. A feature needs both halves (handler +
  option) or it fails at startup.
- **Decorators**: `@CurrentUser()`, `@CurrentSession()`, `@Authenticate({ mfa, verifiedEmail })`,
  `@Public()`. `AuthenticationContext` (AsyncLocalStorage) gives the user to services
  without passing it down.
- **Tokens**: `TokenService.issue()` mints access JWT + opaque rotating refresh token
  (family-based reuse detection). `refresh()`/`revoke()`/`revokeAll()`.
- **MFA, passkeys, OIDC (Google/GitHub/Microsoft), magic links, API keys** are built in.
- **Password hashing** uses scrypt (memory-hard, no native dep); `PasswordHasher`
  exposes `hash/verify/needsRehash`.
- **Mail**: `@nestjs/mail` (`MailModule`, `FileTemplateEngine`, `LogMailTransport`,
  `SmtpTransport`, `ResendTransport`).
- **CSRF**: `app.enableCsrfProtection()` (Nest 12.1+) for all routes.

Consequence for microservices: **only `auth-service` runs `AuthenticationModule` with
stores**. Other services only *verify* tokens — they use `JwtBearerProvider` pointed at
the auth-service's public key/JWKS (or share the HS256 secret for practice), and never
touch sessions/refresh tokens.

## 2. Nx workspace layout

We keep the existing standalone-app pattern (`apps/backend` has its own `package.json`)
so each service controls its own deps. Nx orchestrates via `project.json` per app.

```
apps/
  backend/            # legacy monolith (keep until migration done)
  auth-service/       # NEW: identity + tokens + email verification
  user-service/       # profiles + addresses
  catalog-service/    # products + brands + categories + stock
  order-service/      # orders + order items + statuses
  payment-service/    # payments + provider integration
  review-service/     # reviews + aggregates
  subscription-service/ # tiers + user subscriptions (Polar)
  notification-service/ # email sending (stateless consumer)
  api-gateway/        # HTTP entry point, routing, swagger aggregation
libs/
  shared/             # DTOs, events, money utils, status constants
  auth-client/        # shared JwtBearerProvider + guard config for non-auth services
```

Each app needs: `package.json`, `tsconfig.json`, `nest-cli.json`, `project.json`
(Nx), `src/main.ts`, `src/app/app.module.ts`.

Register every new app in `pnpm-workspace.yaml`:
```yaml
packages:
  - 'apps/*'
```
(Already covers `apps/*`, so new apps are picked up automatically.)

## 3. Service catalog (responsibilities + data ownership)

| Service | Owns (DB tables) | Exposes (sync) | Consumes (async events) |
|---|---|---|---|
| `auth-service` | `users` (identity), `refresh_sessions`, `auth_tokens` | register, login, refresh, logout, me, verify-email, forgot/reset, tokens, MFA, passkeys, OIDC | publishes `user.registered`, `user.verified`, `password.reset` |
| `user-service` | `addresses`, profile fields | get/update profile, address CRUD | `user.registered` → create profile |
| `catalog-service` | `products`, `brands`, `categories` | list/get/create/update/delete products, brands, categories, update stock | `order.created` → decrement stock (or sync call) |
| `order-service` | `orders`, `order_items`, `order_statuses` | create order (transactional), list mine, get by id | publishes `order.created`, `order.paid` |
| `payment-service` | `payments`, `payment_statuses` | create intent, webhook, status | `order.created` → create payment; publishes `payment.captured` |
| `review-service` | `reviews` | create, list by product, aggregates | checks `order-service` for verified purchase (D5) |
| `subscription-service` | `subscription_tiers`, `user_subscriptions` | tiers CRUD, subscribe/cancel (Polar) | `user.registered` |
| `notification-service` | (none / logs) | — | `user.registered`, `user.verified`, `password.reset`, `order.created`, `payment.captured` |
| `api-gateway` | (none) | routes + swagger + rate limit + JWT validation | — |

## 4. Communication

- **Sync (HTTP/gRPC/TCP)** via `ClientProxy` (`ClientsModule` / `ClientProxyFactory`)
  or a simple HTTP client for cross-service calls (order → catalog stock, order → user address).
- **Async (events)** via RabbitMQ/NATS/Redis through `@EventPattern`/`@MessagePattern`
  for notifications, stock decrements, payment capture.
- **Auth propagation**: gateway validates JWT and forwards `x-user-id`/claims header,
  OR each service verifies the JWT itself with `JwtBearerProvider` (recommended: verify
  locally with the public key, no round-trip to auth-service).

## 5. Auth in microservices with the new package

- `auth-service` is the **only** service that issues tokens and owns stores.
  It runs `AuthenticationModule.forRootAsync(...)` with real stores (Prisma/Drizzle).
- Downstream services (`catalog`, `order`, ...) run a **minimal** `AuthenticationModule`
  configured with `JwtBearerProvider` only, using the auth-service's public key:
  ```ts
  @Injectable()
  export class JwtAuth extends JwtBearerProvider<User> {
    constructor(registry: AuthenticationRegistry) {
      super({ jwks: process.env.AUTH_JWKS_URL, issuer: '...', audience: '...' });
      registry.registerProvider(this);
    }
    validate({ sub }: JwtClaims) { return { id: sub, ... }; }
  }
  ```
  They never import stores; `@CurrentUser()` works because the guard populates it.
- `api-gateway` can either (a) validate JWT and forward headers, or (b) be a pure
  reverse proxy and let each service validate. For practice, (b) is simpler and
  matches the package's model.

## 6. Migration order (from monolith)

1. Stand up `auth-service` with `@nestjs/authentication` + in-memory stores; port
   register/login/refresh/logout/verify/reset. Keep `apps/backend` auth running in parallel.
2. Add `libs/shared` (DTOs, events, money). Switch frontend `API_BASE_URL` to gateway.
3. Extract `catalog-service` (products/brands/categories) — read-only first.
4. Extract `order-service` (transactional create) + `user-service` (addresses).
5. Extract `payment-service` + `notification-service`.
6. Extract `review-service` + `subscription-service`.
7. Retire `apps/backend`.

## 7. Scaffold recipe (one service)

Example for `auth-service` (repeat per service, adjust deps):

```bash
# 1. Create the app dir manually (mirror apps/backend) OR use Nx generator:
npx nx g @nx/nest:app --name=auth-service --directory=apps/auth-service \
  --e2eTestRunner=none --linter=eslint

# 2. If Nx generator pulled NestJS 11, bump to 12 in the generated package.json
#    and install @nestjs/authentication:
cd apps/auth-service
pnpm add @nestjs/authentication @nestjs/mail
pnpm add -D @nestjs/testing

# 3. Wire main.ts:
#    const app = await NestFactory.create(AppModule);
#    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
#    await app.listen(process.env.PORT ?? 3001);

# 4. Implement app.module.ts with AuthenticationModule.forRootAsync(...)

# 5. Run:
pnpm --filter @clior/auth-service build
pnpm --filter @clior/auth-service start:dev
```

Notes:
- `@nx/nest` generator currently scaffolds NestJS 11; bump to 12 to use
  `@nestjs/authentication` (peer dep `^12.0.0`).
- Keep each app's `tsconfig.json` with `paths` for `src/*` like the backend.
- Add a `project.json` with `build`/`serve` targets so Nx can run/test/cache them.

## 8. What stays in the monolith for now

`apps/backend` keeps working as the single source of truth until each extracted
service passes its contract tests. Frontend keeps pointing at it via `API_BASE_URL`.

## 9. Open decisions

- Transport: TCP (simplest for practice) vs RabbitMQ (events survive crashes). Start TCP, add a broker later.
- DB: one Postgres instance with separate schemas per service, or separate containers. Start with separate schemas.
- Gateway: NestJS HTTP app with `@nestjs/axios`/http-proxy, or a dedicated reverse proxy (nginx/Traefik). Start with NestJS.
- Shared code: Nx lib (`libs/shared`) vs copy-paste. Use an Nx lib for DTOs/events once 2+ services exist.
