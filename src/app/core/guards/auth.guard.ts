import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from '@core/services/auth.service';

export const authGuard: CanActivateFn = () =>
  inject(AuthService).isLoggedIn() ||
  inject(Router).createUrlTree(['/auth/login']);
