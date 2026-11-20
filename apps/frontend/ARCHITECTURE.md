# Arquitectura Hexagonal + Screaming Architecture en Angular
Idea general
Screaming Architecture: el primer nivel bajo app/ grita el dominio del negocio (products, orders, customers, payments), no capas técnicas (components, services, models).
Hexagonal (puertos y adaptadores): dentro de cada dominio, el domain es el núcleo (no depende de nada), y application, infrastructure y presentation son las capas que orquestan y adaptan hacia afuera.
Regla de dependencia: presentation e infrastructure dependen de domain. domain no depende de nadie.

Excepción pragmática: los puertos de `domain/` importan `Observable` de RxJS. Aquí «domain no depende de nadie» significa que no importa Angular ni infraestructura, no que use cero librerías: el contrato reactivo con RxJS es la única dependencia admitida en el núcleo.


src/
└── app/
    ├── core/                              # Config transversal (NO es un dominio)
    │   ├── config/
    │   ├── interceptors/
    │   └── guards/
    │
    ├── shared/                            # Reutilizable, sin identidad propia
    │   ├── components/                    # botones, inputs, modales, spinners...
    │   ├── utils/
    │   └── pipes/
    │
    ├── layout/                            # Shell de la app (única instancia, estructural)
    │   ├── navbar/
    │   ├── footer/
    │   ├── cookie-banner/
    │   └── mobile-cta/
    │
    ├── products/                          # 👈 GRITA el dominio: "Productos"
    │   ├── domain/                        # Núcleo (hexágono central)
    │   │   ├── models/
    │   │   │   └── product.model.ts       # entidad rica, con invariantes de negocio
    │   │   ├── ports/                     # Interfaces (contratos), devuelven Observable<T>
    │   │   │   ├── in/                    # un puerto por slice: products, brands, categories
    │   │   │   │   ├── view-products.usecase.ts
    │   │   │   │   ├── view-brands.usecase.ts
    │   │   │   │   └── view-categories.usecase.ts
    │   │   │   └── out/                   # repositorios: product / brand / category
    │   │   │       ├── product-repository.port.ts
    │   │   │       ├── brand-repository.port.ts
    │   │   │       └── category-repository.port.ts
    │   │   └── services/
    │   │       └── product-domain.service.ts
    │   │
    │   ├── application/                   # Casos de uso — orquesta el dominio
    │   │   ├── view-products.use-case.ts  # implementan los puertos "in"
    │   │   ├── view-brands.use-case.ts
    │   │   ├── view-categories.use-case.ts
    │   │   └── product-view.model.ts      # ProductView: ViewModel plano para la UI
    │   │
    │   ├── infrastructure/                # Adaptadores secundarios (driven)
    │   │   ├── adapters/
    │   │   │   ├── http-product.adapter.ts    # implementan los puertos "out"
    │   │   │   ├── http-brand.adapter.ts
    │   │   │   └── http-category.adapter.ts
    │   │   └── mappers/                   # DTO → domain, SOLO si DTO ≠ domain model
    │   │       ├── product.mapper.ts      # ProductDto → Product (priceCents → price)
    │   │       ├── brand.mapper.ts        # BrandApi → BrandRecord
    │   │       └── category.mapper.ts     # CategoryDto → CategoryOption
    │   │
    │   └── presentation/                  # Adaptadores primarios (driving / UI)
    │       ├── views/                     # pantallas/rutas
    │       │   ├── product-detail/
    │       │   │   ├── product-detail.view.ts
    │       │   │   └── product-detail.view.html
    │       │   ├── product-list/
    │       │   └── brand-list/            # vista del slice de marcas
    │       ├── components/                # componentes propios del dominio
    │       │   └── product-card/
    │       ├── resources/                 # estado de lectura gestionado por Angular 22
    │       │   ├── products.resource.ts   # resource + linkedSignal + debounced
    │       │   ├── brands.resource.ts
    │       │   └── categories.resource.ts
    │       ├── data/                      # modelos de vista compartidos del catálogo
    │       │   └── catalog.models.ts
    │       └── services/                  # fachada sin HTTP: agrega los tres resources
    │           └── catalog.resource.ts
    │
    ├── customers/                         # 👈 mismo esqueleto que products
    │   ├── domain/
    │   ├── application/
    │   ├── infrastructure/
    │   └── presentation/
    │
    └── payments/                          # 👈 mismo esqueleto que products
        ├── domain/
        ├── application/
        ├── infrastructure/
        └── presentation/

## Notas de arquitectura

**Tres slices de catálogo.** `products/` contiene tres slices paralelos — products, brands, categories — con el mismo esqueleto (puerto `in`, puerto `out`, caso de uso, adaptador HTTP, mapper y resource). Cada vista consume su resource; la de marcas vive en `presentation/views/brand-list/`.

| Slice | puerto `in` | adaptador | mapper | resource |
| --- | --- | --- | --- | --- |
| products | view-products | http-product | product | products |
| brands | view-brands | http-brand | brand | brands |
| categories | view-categories | http-category | category | categories |

**Mappers (`infrastructure/mappers/`).** Existen solo cuando el DTO difiere del modelo de dominio: traducen la forma del transporte (`priceCents`, `imageUrl`, `BrandApi`, `CategoryDto`) a la entidad o valor de dominio. Si DTO y dominio coinciden, no hay mapper.

**Resources (`presentation/resources/`).** Angular 22 gestiona aquí el estado de lectura con `resource`, `linkedSignal` y `debounced` (búsqueda diferida, paginación por cursor). El `loader` delega en el caso de uso de `application/` vía `firstValueFrom`; la presentación nunca llama HTTP directo. `httpResource` es la API hermana para cuando el recurso se lee directamente por HTTP; acá el dato llega por puertos, así que se usa `resource`. `CatalogResource` en `presentation/services/` solo agrega los tres resources como fachada para las vistas.

**`presentation/state/`.** Solo para estado UI verdaderamente compartido, p. ej. `auth/presentation/state/` con `AuthStore` (`signalStore` de NgRx) y helpers de formulario. El antiguo `products/presentation/state/product.store.ts` (`ProductStore`) se eliminó por código muerto: el estado del catálogo vive ahora en los resources.