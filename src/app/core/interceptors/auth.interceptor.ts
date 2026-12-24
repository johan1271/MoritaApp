import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpRequest,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { environment } from '@environments/environment';
import { AuthService } from '../services/auth.service';

const withToken = (req: HttpRequest<unknown>, token: string | null) =>
  token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

/** Firma las peticiones a la API y, si el access token venció, lo renueva y repite una vez. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const url = req.url;
  if (
    !url.startsWith(`${environment.apiUrl}/`) ||
    url.startsWith(`${environment.apiUrl}/auth/token`)
  )
    return next(req);

  const auth = inject(AuthService);
  const router = inject(Router);
  return next(withToken(req, auth.token)).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401)
        return throwError(() => error);
      return from(auth.refresh()).pipe(
        switchMap((token) => {
          if (token) return next(withToken(req, token));
          router.navigate(['/auth/login']);
          return throwError(() => error);
        }),
      );
    }),
  );
};
