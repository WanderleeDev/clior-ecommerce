import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { NgxIconify } from 'ngx-iconify-stack';
import { SectionTag } from './section-tag';
import { CtaButton } from './cta-button';
import { ContentUsecase } from '../content/application/content.usecase';

@Component({
  selector: 'app-faq',
  standalone: true,
  imports: [NgxIconify, SectionTag, CtaButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './faq.html',
  styleUrl: './faq.css',
})
export class Faq {
  private readonly content = inject(ContentUsecase);
  protected readonly faqs = this.content.faqs;
}
