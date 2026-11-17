import { TestBed } from '@angular/core/testing';
import { toast } from 'ngx-sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ToastCard } from '../components/toast-card';
import { Toaster } from './toaster';

describe('Toaster (US-002)', () => {
  let toaster: Toaster;
  let custom: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.restoreAllMocks();
    custom = vi.spyOn(toast, 'custom').mockImplementation(() => '' as never);
    TestBed.configureTestingModule({});
    toaster = TestBed.inject(Toaster);
  });

  it('renders a warning through the custom card with that tone', () => {
    toaster.warning('Tu sesión sigue abierta en el servidor', 'No pudimos cerrarla.');

    expect(custom).toHaveBeenCalledTimes(1);
    const [component, options] = custom.mock.calls[0] as [unknown, { duration: number; componentProps: unknown }];
    expect(component).toBe(ToastCard);
    expect(options).toEqual({
      duration: 6000,
      componentProps: {
        tone: 'warning',
        title: 'Tu sesión sigue abierta en el servidor',
        description: 'No pudimos cerrarla.',
      },
    });
  });

  it('defaults to the info tone and keeps the title where it belongs', () => {
    toaster.info('Guardado');

    const [, options] = custom.mock.calls[0] as [unknown, { componentProps: unknown }];
    expect(options.componentProps).toEqual({ tone: 'info', title: 'Guardado', description: undefined });
  });
});
