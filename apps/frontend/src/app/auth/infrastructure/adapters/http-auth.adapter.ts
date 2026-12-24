import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, finalize, map, of, switchMap, throwError, type Observable } from 'rxjs';
import { API_BASE_URL } from '../../../shared/http/api-base-url.token';
import type { LoginCredentials, RecoverData, User } from '../../domain/models/auth.model';
import { AuthRepositoryPort } from '../../domain/ports/out/auth-repository.port';
import { SessionService } from '../session/session.service';
import { toAuthError } from './auth-error.mapper';
import { toUser, type ApiUser } from './auth-user.mapper';

interface TokenResponse {
  accessToken: string;
  expiresIn?: number;
}

@Injectable()
export class HttpAuthAdapter extends AuthRepositoryPort {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly session = inject(SessionService);

  override login(credentials: LoginCredentials): Observable<User> {
    return this.http
      .post<TokenResponse>(`${this.baseUrl}/auth/sign-in`, credentials, { withCredentials: true })
      .pipe(
        switchMap((response) => {
          this.session.setToken(response.accessToken);
          return this.http
            .get<ApiUser>(`${this.baseUrl}/me`)
            .pipe(map((apiUser) => toUser(apiUser)));
        }),
        catchError((error: unknown) => throwError(() => toAuthError(error))),
      );
  }

  override recover(data: RecoverData): Observable<void> {
    return this.http
      .post<void>(`${this.baseUrl}/auth/password/forgot`, data, { withCredentials: true })
      .pipe(catchError((error: unknown) => throwError(() => toAuthError(error))));
  }

  override resetPassword(token: string, password: string): Observable<void> {
    return this.http
      .post<void>(`${this.baseUrl}/auth/password/reset`, { token, password }, { withCredentials: true })
      .pipe(catchError((error: unknown) => throwError(() => toAuthError(error))));
  }

  override currentUser(): Observable<User | null> {
    if (!this.session.token()) return of(null);
    return this.http.get<ApiUser>(`${this.baseUrl}/me`).pipe(
      map(toUser),
      catchError(() => of(null)),
    );
  }

  override logout(): Observable<void> {
    return this.http
      .post<void>(`${this.baseUrl}/auth/logout`, {}, { withCredentials: true })
      .pipe(
        catchError((error: unknown) => throwError(() => toAuthError(error))),
        finalize(() => this.session.clear()),
      );
  }

  override updateProfile(name: string): Observable<User> {
    return this.http
      .patch<{ userId: string; name: string; petType?: string | null; memberSince?: string }>(
        `${this.baseUrl}/profile`,
        { name },
        { withCredentials: true },
      )
      .pipe(
        switchMap((profile) =>
          this.http.get<ApiUser>(`${this.baseUrl}/me`).pipe(
            map((me) => toUser({ ...me, name: profile.name, petType: profile.petType ?? me.petType })),
          ),
        ),
        catchError((error: unknown) => throwError(() => toAuthError(error))),
      );
  }

  override changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.http
      .post<void>(
        `${this.baseUrl}/auth/password/change`,
        { currentPassword, newPassword },
        { withCredentials: true },
      )
      .pipe(catchError((error: unknown) => throwError(() => toAuthError(error))));
  }
}
