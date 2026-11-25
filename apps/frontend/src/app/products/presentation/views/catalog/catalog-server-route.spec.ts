import { RenderMode } from '@angular/ssr';
import { serverRoutes } from '../../../../app.routes.server';

describe('catalogo server route', () => {
  it('is client-rendered so product data is never prerendered stale', () => {
    const catalogo = serverRoutes.find((route) => route.path === 'catalogo');
    expect(catalogo?.renderMode).toBe(RenderMode.Client);
    expect(serverRoutes.find((route) => route.path === '**')?.renderMode).toBe(
      RenderMode.Prerender,
    );
  });
});
