import { InjectionToken } from '@angular/core';
import { ContentPort } from './domain/content.port';
import { MockContentAdapter } from './infrastructure/mock-content.adapter';

export const CONTENT_PORT = new InjectionToken<ContentPort>('CONTENT_PORT', {
  providedIn: 'root',
  factory: () => new MockContentAdapter(),
});
