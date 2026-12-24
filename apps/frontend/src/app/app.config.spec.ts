import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideLocationMocks } from '@angular/common/testing';
import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { appConfig } from './app.config';
import { SessionService } from './auth/infrastructure/session/session.service';
import { AuthStore } from './auth/presentation/state/auth.store';

describe('appConfig session bootstrap', () => {
  it('leaves the user as a guest when refresh answers 204', async () => {
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClient(),
        provideHttpClientTesting(),
        provideLocationMocks(),
      ],
    });

    const initStatus = TestBed.inject(ApplicationInitStatus);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne((request) => request.url.includes('/auth/token/refresh')).flush(
      null,
      { status: 204, statusText: 'No Content' },
    );
    await initStatus.donePromise;

    const store = TestBed.inject(AuthStore);
    const session = TestBed.inject(SessionService);
    expect(store.current()).toBeNull();
    expect(store.isLoggedIn()).toBe(false);
    expect(session.token()).toBeNull();
    http.verify();
  });
});
