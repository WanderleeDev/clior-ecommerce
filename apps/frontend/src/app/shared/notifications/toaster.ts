import { Injectable } from '@angular/core';
import { toast } from 'ngx-sonner';
import { ToastCard, type ToastTone } from '../components/toast-card';

/**
 * Application toasts.
 *
 * Views depend on this class instead of ngx-sonner directly: the library stays
 * an infrastructure detail, the card keeps the design tokens, and specs can
 * provide a plain stub.
 */
@Injectable({ providedIn: 'root' })
export class Toaster {
  info(title: string, description?: string): void {
    this.show('info', title, description);
  }

  warning(title: string, description?: string): void {
    this.show('warning', title, description);
  }

  private show(tone: ToastTone, title: string, description?: string): void {
    toast.custom(ToastCard, {
      duration: 6000,
      componentProps: { tone, title, description },
    });
  }
}
