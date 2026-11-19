import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { NgxIconify } from 'ngx-iconify-stack';
import { ContentUsecase } from '../../../shared/content/application/content.usecase';

@Component({
  selector: 'app-shop-categories',
  imports: [NgxIconify],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-categories.html',
})
export class ShopCategories {
  private readonly content = inject(ContentUsecase);
  protected readonly categories = this.content.shopCategories;
}
