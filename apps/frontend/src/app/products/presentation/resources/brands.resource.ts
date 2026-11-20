import { isPlatformServer } from '@angular/common';
import { computed, inject, Injectable, PLATFORM_ID, resource } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ViewBrandsUsecase } from '../../domain/ports/in/view-brands.usecase';
import type { CatalogOption } from '../data/catalog.models';

@Injectable({ providedIn: 'root' })
export class BrandsResource {
  private readonly usecase = inject(ViewBrandsUsecase);
  private readonly platformId = inject(PLATFORM_ID);

  readonly page = resource({
    params: () => (isPlatformServer(this.platformId) ? undefined : true),
    loader: async () => firstValueFrom(this.usecase.options()),
  });

  readonly options = computed<CatalogOption[]>(() =>
    this.page.hasValue() ? this.page.value() : [],
  );
}
