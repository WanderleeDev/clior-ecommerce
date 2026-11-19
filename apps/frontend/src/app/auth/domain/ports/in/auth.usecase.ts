import type { Observable } from 'rxjs';
import type { LoginCredentials, RecoverData, RegisterData, RegisterResult, User } from '../../models/auth.model';

export abstract class AuthUsecase {
  abstract login(credentials: LoginCredentials): Observable<User>;
  abstract register(data: RegisterData): Observable<RegisterResult>;
  abstract verifyEmail(token: string): Observable<void>;
  abstract resendVerification(email: string): Observable<void>;
  abstract recover(data: RecoverData): Observable<void>;
  abstract resetPassword(token: string, password: string): Observable<void>;
  abstract me(): Observable<User | null>;
  abstract logout(): Observable<void>;
  abstract updateProfile(name: string): Observable<User>;
  abstract changePassword(currentPassword: string, newPassword: string): Observable<void>;
}
