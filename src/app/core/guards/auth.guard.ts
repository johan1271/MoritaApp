import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = async (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  
  // Wait for Firebase to check if there's a persisted session
  const user = await authService.waitForAuthState();
  
  if (user) {
    return true;
  } else {
    router.navigate(['/auth/login']);
    return false;
  }
};
