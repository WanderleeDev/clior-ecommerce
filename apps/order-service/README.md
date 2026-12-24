# order-service

Microservicio de **carrito de compras** y **pedidos/checkout**. El carrito se persiste por usuario; el checkout valida items, congela snapshots de producto/dirección, calcula total y crea la orden.

- **Puerto:** `3010`
- **Base de datos:** `orders_db` (Postgres, puerto 5434)
- **Swagger:** `http://localhost:3010/api/docs`

## Modelos

- **Cart / CartItem**: carrito por usuario; items con snapshot de nombre, precio, imagen.
- **Order / OrderItem**: pedido con items congelados, `status` (`pending|paid|shipped|completed|cancelled`), `totalCents`, `addressSnapshot` (Json), `idempotencyKey`.

Sin FKs cross-DB: producto y dirección se guardan como snapshots (patrón microservicio).

## Endpoints

### Carrito (JWT customer)

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/cart` | Obtiene/crea carrito con items. |
| POST | `/cart/items` | Agrega `{ productId, qty }`; mergea qty si existe. |
| PATCH | `/cart/items/:itemId` | Actualiza qty (0 elimina). |
| DELETE | `/cart/items/:itemId` | Elimina item. |
| DELETE | `/cart` | Vacía el carrito. |

### Pedidos (JWT customer)

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/orders/checkout` | Crea orden desde el carrito + `addressSnapshot` + `idempotencyKey?`. Limpia el carrito. |
| GET | `/orders` | Pedidos del usuario. |
| GET | `/orders/:id` | Detalle (solo owner; ajeno → 404). |

## Orquestación

- **CatalogProviderPort**: `MockCatalogClient` (tests/CI, `CATALOG_MOCK=true` o `NODE_ENV=test`) y `HttpCatalogClient` (dev real, `CATALOG_SERVICE_URL`). Se usa para hidratar precio/nombre/imagen al agregar y re-validar en checkout (best-effort; si catálogo no responde, usa el snapshot del carrito).
- **Pago y lealtad**: NO se llaman síncronamente en la creación de la orden. La orden queda `pending`; la vinculación con payment-service y la acreditación de puntos Huella (`POST /internal/loyalty/earn` en user-service) se harán por eventos/webhooks en una iteración futura.

## Variables de entorno

Ver `.env.example`.

| Variable | Dev | Descripción |
|---|---|---|
| `DATABASE_URL` | `postgresql://clior:clior@localhost:5434/orders_db` | Prisma. |
| `JWT_SECRET` | `dev-secret-...` (≥32) | Verificar JWT (compartido). |
| `PORT` | `3010` | Puerto. |
| `CATALOG_SERVICE_URL` | `http://localhost:3009` | Catálogo. |
| `CATALOG_MOCK` | `false` (`true` en test) | Usar cliente mock de catálogo. |
| `APP_URL` | `http://localhost:4200` | CORS. |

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

10 e2e: health, 401 sin token, agregar item + snapshot, merge de qty, update/remove, checkout vacío 400, checkout con items → pending + total + carrito limpio, idempotencia, list/detalle/404 cross-user, validación 400.
