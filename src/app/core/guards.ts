import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, RolSimap } from './auth.service';

/** Requiere sesion; si la ruta define data.roles, ademas exige uno de esos roles. */
export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.autenticado() || !auth.token()) {
    return router.createUrlTree(['/login'], { queryParams: { volver: state.url } });
  }
  const roles = route.data['roles'] as RolSimap[] | undefined;
  if (roles && !auth.tieneRol(...roles)) {
    return router.createUrlTree([auth.inicio()]);
  }
  return true;
};
