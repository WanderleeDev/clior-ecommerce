import { isPlatformServer } from '@angular/common';
import { computed, inject, Injectable, PLATFORM_ID, resource } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ViewCategoriesUseCase } from '../../application/view-categories.use-case';
import type { CatalogOption } from '../data/catalog.models';

@Injectable({ providedIn: 'root' })
export class CategoriesResource {
  private readonly usecase = inject(ViewCategoriesUseCase);
  private readonly platformId = inject(PLATFORM_ID);

  readonly page = resource({
    params: () => (isPlatformServer(this.platformId) ? undefined : true),
    loader: async () => firstValueFrom(this.usecase.list()),
  });

  readonly options = computed<CatalogOption[]>(() =>
    this.page.hasValue() ? this.page.value() : [],
  );
}
