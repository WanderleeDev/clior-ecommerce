# US-020 — Categorías reales del catálogo

| Field | Value |
| --- | --- |
| ID | `US-020` |
| Priority | Should |
| Story status | Done |
| Implementation status | Real |
| Routes | `/catalogo` (filtro por categoría, pendiente de cableado en US-005) |
| Endpoints | `GET /api/categories` |
| Roadmap | P2-1 |

## Acceptance criteria

**AC-020-01 — Categorías de mascota**
El seed define exactamente 10 categorías: `Perros`, `Gatos`, `Alimento`, `Snacks`, `Juguetes`, `Higiene`, `Descanso`, `Paseo`, `Accesorios`, `Packs Ahorro`, con slugs estables y sin sufijos numéricos. Ya no se usa `faker.commerce.department()`.

**AC-020-02 — Endpoint público**
`GET /api/categories` responde 200 con `{ id, name, slug }[]` ordenado por nombre, sin autenticación.

**AC-020-03 — Datos existentes**
Las 10 filas de la BD de desarrollo se renombran en el lugar; los 1000 productos siguen referenciando categorías y no se rompe ninguna FK.

## Current state

- Seed: `PET_CATEGORIES` en `apps/backend/prisma/seed.ts` como fuente de verdad para rebuilds.
- Backend: `CategoryController`, `ListCategoriesUseCase`, `PrismaCategoryRepository`, DTO y tests, siguiendo el patrón de brands.
- Datos verificados: 10 categorías con nombres de mascota, 1000 productos con `categoryId` válido, API pública 200 con las 10 categorías ordenadas.
- Fuera de alcance: `ProductImage` y galería de 4 fotos por producto (P2-9), y el cableado del filtro de categorías en el front (US-005).
