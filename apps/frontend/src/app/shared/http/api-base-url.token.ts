import { isPlatformServer } from '@angular/common';
import { PLATFORM_ID, inject, InjectionToken } from '@angular/core';

/**
 * Base URL for the Clior API.
 *
 * Browser: same-origin relative path (`/api`). The dev proxy and the Nginx
 * container both forward `/api/*` to the API gateway, keeping cookies same-site.
 *
 * SSR (Node): calls the gateway directly. `API_URL` lets containers point at the
 * gateway service name (e.g. http://api-gateway:4000); falls back to the local
 * dev default.
 */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => {
    if (!isPlatformServer(inject(PLATFORM_ID))) return '/api';
    const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
    return env?.['API_URL'] || 'http://127.0.0.1:4000';
  },
});
