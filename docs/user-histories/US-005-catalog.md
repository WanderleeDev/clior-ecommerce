# US-005 — Explorar el catálogo

| Field | Value |
| --- | --- |
| ID | `US-005` |
| Priority | Must |
| Story status | Done |
| Implementation status | Real |
| Routes | `/catalogo` (client-rendered) |
| Endpoints | `GET /api/products`, `GET /api/brands`, `GET /api/categories` |
| Depends on | US-018 (foundation), P0 |
| Roadmap | P2-1..P2-4, P2-7, P2-8 |

## Acceptance criteria

**AC-005-01 — Datos reales**
`/catalogo` consume `GET /api/products`: paginación por cursor (`limit`, `cursor`, `nextCursor`, `hasMore`), filtros por marca, categoría, búsqueda, precio, stock y orden. No queda bindings a `MockProductAdapter`.

**AC-005-02 — Filtros reales**
Las opciones de marca y categoría viven en `httpResource` leyendo `/api/brands` y `/api/categories`. Cambiar un filtro dispara un refetch reactivo y cancela el pedido anterior.

**AC-005-03 — Scroll infinito y virtualización**
La grilla usa `cdk-virtual-scroll-viewport` con `*cdkVirtualFor` y `itemSize` explícito: solo se montan las filas visibles. Un div invisible al final del grid lleva la directiva `appObserveIntersection`, que encapsula el `IntersectionObserver` y emite cuando entra al viewport; la vista responde cargando la siguiente página por `cursor`. No hay listeners de scroll ni botón “Cargar más”. Se respeta `prefers-reduced-motion`.

**AC-005-04 — Sin prerender obsoleto**
`/catalogo` es `RenderMode.Client`: el inventario no se hornea en el build.

## Current state

- Frontend: `ProductRepositoryPort.findPage` + `HttpProductAdapter` + `ViewProductsUseCase.list(query)` para la capa de dominio; `CatalogResource` con `httpResource` para los reads reactivos de la vista.
- Dependencia: `@angular/cdk@21.2.14` agregada para la grilla virtual; `ngxtension@7.3.1` para los `linkedQueryParam` del catálogo.
- Estado de filtros: la URL es la fuente de verdad (`marca`, `categoria`, `orden`, `q`). El `resource` lee esos signals directamente; `q` usa `replaceUrl` y `debounced(300)`, mientras marca/categoría/orden escriben historial para que back/forward restaure los filtros.
- Multi-selección: `marca`/`categoria` aceptan varios nombres separados por coma (`?marca=Clior,Bark`), se resuelven a ids y viajan como `brandIds`/`categoryIds` repetidos; el backend valida arrays, los aplica con `in` y liga el cursor al conjunto exacto de filtros. El formulario singular `?marca=Bark` y los parámetros `brandId`/`categoryId` siguen funcionando.
- Presentación: el CSS del catálogo y el skeleton viven en archivos externos (`catalog-view.css`, `ProductSkeleton`); el observer es una directiva reutilizable y el ciclo de vida usa `afterNextRender` en lugar de `ngAfterViewInit`.
- Verificado en vivo: tarjetas con productos de la BD, viewport con `scrollHeight` 2880 y solo 2 filas montadas en el DOM, 43 marcas y 10 categorías en filtros, 0 errores de consola.

## Known gaps (deferred)

- `ProductDto` no expone `rating`, `reviews`, `brandId` ni `categoryId`; el adaptador usa defaults seguros y la tarjeta oculta la fila de rating cuando no hay datos. Reseñas reales → US-014.
