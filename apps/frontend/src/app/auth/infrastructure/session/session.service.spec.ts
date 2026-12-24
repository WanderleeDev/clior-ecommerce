import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthError } from '../../domain/errors/auth.error';
import type { User } from '../../domain/models/auth.model';
import { SessionService } from './session.service';

const apiUser = {
  id: 'user-1',
  email: 'maria@example.com',
  name: 'Maria',
  role: 'customer',
  petType: null,
  createdAt: '2024-01-15T12:00:00.000Z',
};

const REFRESH_URL = '/api/auth/token/refresh';
const ME_URL = '/api/me';

/** Flush the token-only refresh response, then the follow-up GET /me hydration. */
function flushRefreshWithUser(
  http: HttpTestingController,
  token = 'access-2',
  user: typeof apiUser | null = apiUser,
) {
  http.expectOne(REFRESH_URL).flush({ accessToken: token, expiresIn: 900 });
  const me = http.expectOne(ME_URL);
  if (user) {
    me.flush(user);
  } else {
    me.flush(null);
  }
}

describe('SessionService', () => {
  let session: SessionService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    session = TestBed.inject(SessionService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('keeps the access token in memory only', () => {
    session.setToken('access-1');

    expect(session.token()).toBe('access-1');

    session.clear();
    expect(session.token()).toBeNull();
  });

  it('reports no session with null when the backend answers 204', () => {
    let user: User | null | undefined;
    session.refresh().subscribe((value) => (user = value));

    http.expectOne(REFRESH_URL).flush(null, { status: 204, statusText: 'No Content' });

    expect(user).toBeNull();
    expect(session.token()).toBeNull();
    http.expectNone(ME_URL);
  });

  it('refreshes through the cookie endpoint, hydrates via /me and stores the rotated token', () => {
    let user: User | null | undefined;
    session.refresh().subscribe((value) => (user = value));

    const request = http.expectOne(REFRESH_URL);
    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);

    request.flush({ accessToken: 'access-2', expiresIn: 900 });

    const me = http.expectOne(ME_URL);
    expect(me.request.method).toBe('GET');
    me.flush(apiUser);

    expect(session.token()).toBe('access-2');
    expect(user?.id).toBe('user-1');
  });

  it('shares a single refresh request between concurrent callers', () => {
    const users: Array<User | null> = [];
    session.refresh().subscribe((value) => users.push(value));
    session.refresh().subscribe((value) => users.push(value));

    const refresh = http.expectOne(REFRESH_URL);
    refresh.flush({ accessToken: 'access-2', expiresIn: 900 });

    const me = http.expectOne(ME_URL);
    me.flush(apiUser);

    expect(users).toHaveLength(2);
    expect(users[0]?.id).toBe('user-1');
    expect(users[1]?.id).toBe('user-1');
    http.expectNone(REFRESH_URL);
  });

  it('issues a new request once the previous refresh completed (rotation)', () => {
    session.refresh().subscribe();
    flushRefreshWithUser(http, 'access-2');

    session.refresh().subscribe();
    flushRefreshWithUser(http, 'access-3');

    expect(session.token()).toBe('access-3');
  });

  it('clears the session and surfaces a typed error when refresh fails', () => {
    session.setToken('stale-access');
    let caught: unknown;
    session.refresh().subscribe({ error: (error: unknown) => (caught = error) });

    http
      .expectOne(REFRESH_URL)
      .flush({ message: 'Invalid refresh token' }, { status: 401, statusText: 'Unauthorized' });

    expect(caught).toBeInstanceOf(AuthError);
    expect(session.token()).toBeNull();
    http.expectNone(ME_URL);
  });
});
