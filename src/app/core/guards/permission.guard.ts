import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '@core/services/auth.service';

/** Deja entrar a quien tenga alguno de los permisos; a los demás los lleva a productos. */
export const permissionGuard = (...permissions: string[]): CanActivateFn => () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isLoggedIn()) return router.createUrlTree(['/auth/login']);
  return permissions.some((p) => auth.can(p)) || router.createUrlTree(['/inventory']);
};
