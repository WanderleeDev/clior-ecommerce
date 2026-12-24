# user-service

Microservicio de perfil de usuario y libretas de direcciones. No gestiona credenciales (eso es auth-service).

- **Puerto:** `3002`
- **Base de datos:** `users_db` (Postgres, puerto 5434 en dev)
- **Swagger:** `http://localhost:3002/api/docs`

## Endpoints

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/profile` | Bearer | Perfil del usuario (name, petType, memberSince). |
| PATCH | `/profile` | Bearer | Actualiza name y/o petType. |
| GET | `/addresses` | Bearer | Lista direcciones. |
| POST | `/addresses` | Bearer | Crea dirección (default rule). |
| PATCH | `/addresses/:id` | Bearer | Actualiza dirección (solo owner). |
| DELETE | `/addresses/:id` | Bearer | Elimina dirección (solo owner). |
| PATCH | `/addresses/:id/default` | Bearer | Marca como default. |
| POST | `/internal/profiles` | Pública (interna) | Crea perfil (llamado por auth-service en registro). |
| GET | `/loyalty` | Bearer | Saldo de puntos Huella. |
| GET | `/loyalty/transactions` | Bearer | Historial de puntos. |
| POST | `/loyalty/redeem` | Bearer | Canjea puntos por descuento (valida saldo). |
| POST | `/internal/loyalty/earn` | Pública (interna) | Acredita puntos por compra; aplica multiplicador por tier (Huella 1.5×, Compañero 2×, Manada 3×). |
| GET | `/health` | Pública | Liveness. |

## Variables de entorno

Ver `.env.example`.

| Variable | Dev | Prod | Descripción |
|---|---|---|---|
| `DATABASE_URL` | `postgresql://clior:clior@localhost:5434/users_db` | URL prod | Prisma. |
| `JWT_SECRET` | `dev-secret-at-least-32-chars-long!!` | Secreto ≥32 chars | Debe coincidir con auth-service para verificar JWT. |
| `PORT` | `3002` | `3002` | Puerto. |
| `NODE_ENV` | `development` | `production` | Entorno. |
| `APP_URL` | `http://localhost:4200` | URL frontend | CORS. |

## Reglas de direcciones

- Solo el owner puede leer/modificar/eliminar.
- Primera dirección o `isDefault: true` → se marca default y se quita de las demás.
- Al eliminar la default, la siguiente se vuelve default.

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

15 e2e: profile GET/PATCH, addresses CRUD, default rules, ownership (404 para otro usuario), validación Zod, 401 sin token.
