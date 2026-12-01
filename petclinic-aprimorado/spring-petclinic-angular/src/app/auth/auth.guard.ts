import {inject} from '@angular/core';
import {CanActivateFn, Router} from '@angular/router';
import {map} from 'rxjs';
import {AuthService} from './auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.check().pipe(map(ok => ok ? true : router.createUrlTree(['/login'])));
};
export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.check().pipe(map(ok => !ok ? router.createUrlTree(['/login']) : auth.account()?.admin ? true : router.createUrlTree(['/welcome'])));
};
