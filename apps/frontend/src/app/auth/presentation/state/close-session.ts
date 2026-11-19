import { catchError, firstValueFrom, of } from 'rxjs';
import { AuthUsecase } from '../../domain/ports/in/auth.usecase';
import { AuthStore } from './auth.store';

export async function closeSession(auth: AuthUsecase, store: InstanceType<typeof AuthStore>): Promise<void> {
  await firstValueFrom(auth.logout().pipe(catchError(() => of(undefined))));
  store.clear();
}
