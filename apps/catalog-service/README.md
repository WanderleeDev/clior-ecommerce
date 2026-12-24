# catalog-service

Microservicio de catálogo: productos, marcas, categorías e imágenes. Lectura pública con paginación cursor y filtros. Escritura admin (JWT + rol) pendiente.

- **Puerto:** `3009`
- **Base de datos:** `catalog_db` (Postgres, puerto 5434)
- **Swagger:** `http://localhost:3009/api/docs`

## Endpoints

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/health` | Pública | Liveness. |
| GET | `/products` | Pública | Lista cursor + filtros. |
| GET | `/products/:idOrSku` | Pública | Detalle con imágenes, marca, categoría. |
| GET | `/brands` | Pública | Lista marcas. |
| GET | `/categories` | Pública | Lista categorías. |

### Query params `/products`

`limit` (1–100, default 20), `cursor`, `search`, `brandId`, `categoryId`, `brandIds` (CSV), `categoryIds` (CSV), `minPrice`, `maxPrice`, `inStock`, `sort` (`newest` | `price_asc` | `price_desc`).

Respuesta: `{ items, nextCursor, prevCursor, hasMore }`.

## Imágenes

Cada producto tiene 4 imágenes (`ProductImage`): `front` (thumbnail), `angle`, `detail`, `lifestyle`. Las URLs son del bucket Cloudflare/R2:

```
https://media.wanderlee.site/images/products/<sku>/<file>.webp
```

No se sirven archivos locales. El seed une `apps/catalog-service/manifest.json` (URLs CDN) con `data/image-index/manifest.json` (metadata name/category/brand) por `sku`.

## Variables de entorno

Ver `.env.example`.

| Variable | Dev | Descripción |
|---|---|---|
| `DATABASE_URL` | `postgresql://clior:clior@localhost:5434/catalog_db` | Prisma. |
| `JWT_SECRET` | `dev-secret-...` (≥32) | Verificar JWT (compartido con auth-service). |
| `PORT` | `3009` | Puerto. |
| `APP_URL` | `http://localhost:4200` | CORS. |

## Seed

```bash
pnpm install
pnpm prisma:generate
pnpm prisma db push
# poblar desde manifests (SQL generado): ver /tmp/gen_seed_sql.py o prisma/seed.ts
```

Datos: 6 categorías, 43 marcas, 1000 productos, 4000 imágenes. Precio/stock deterministas por hash del SKU.

## Comandos

```bash
pnpm test
pnpm build
pnpm start:dev
```

## Tests

9 e2e: health, brands (≥40), categories (≥6), products + imágenes, paginación cursor, filtros, sort, detalle/404, validación 400.

> Pendiente: rutas admin CRUD (`POST/PATCH/DELETE /products`, stock) con JWT + rol admin y sus tests 401/403/2xx.
