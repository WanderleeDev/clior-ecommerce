import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { NgxSonnerToaster } from 'ngx-sonner';
import { Navbar } from './layout/navbar';
import { Footer } from './layout/footer';
import { MobileCta } from './layout/mobile-cta';
import { CookieBanner } from './layout/cookie-banner';

@Component({
  // Added by the Angular 22 change-detection-eager migration to preserve pre-v22 behavior.
  // eslint-disable-next-line @angular-eslint/prefer-on-push-component-change-detection
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterModule, NgxSonnerToaster, Navbar, Footer, MobileCta, CookieBanner],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected title = 'Clior Pets';
}
