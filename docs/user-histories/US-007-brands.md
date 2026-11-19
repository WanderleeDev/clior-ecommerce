# US-007 — Explorar marcas

| Field | Value |
| --- | --- |
| ID | `US-007` |
| Priority | Must |
| Story status | Done |
| Implementation status | Real |
| Routes | `/marcas` (prerendered) |
| Endpoints | `GET /api/brands` |
| Depends on | US-018 (foundation), P0 |
| Roadmap | P2-1 (brands half), P2-5 |

## Acceptance criteria

**AC-007-01 — Directorio real**
Given a visitor, when they open `/marcas`, the page shows the 43 brands from the `brands` table with their real descriptions and logos. No hardcoded brand array remains.

**AC-007-02 — Filtro y navegación**
The letter filter is local state and issues no request. Each brand links to `/catalogo?marca=<name>`. The copy shows `43 marcas en tienda` and `42 marcas aliadas`.

**AC-007-03 — Prerender**
`/marcas` is prerendered: the brand list is fetched during the build through the server-side API base URL, so the static HTML already contains all 43 links. The client hydrates the same content without an extra visible error state.

## Current state

- Backend: public `GET /api/brands` returns `{ id, name, slug, description, logoUrl }[]` ordered by name, backed by Prisma.
- Frontend: `BrandRepositoryPort → HttpBrandAdapter → ViewBrandsUseCase → ViewBrandsUsecase → BrandListView`; API records map to the existing `Brand` view model.
- Verified: build prerenders `/marcas` with 43 `/catalogo?marca=` links and no error copy; public API 200; browser h1 `Marcas aliadas.` with 43 links.

## Out of scope

`GET /api/categories` and the seed rewrite that replaces the 10 generic faker categories with pet categories remain pending (P2-1 / P2-9) and are tracked as their own story.
