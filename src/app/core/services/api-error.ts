import { HttpErrorResponse } from '@angular/common/http';

/** Mensaje para mostrar: el de la API si explica el problema; si no, uno general. */
export function apiErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) return fallback;
  if (error.status === 0)
    return 'No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.';
  if (error.status === 429)
    return 'Demasiados intentos. Espera un minuto y vuelve a intentar.';
  if (error.status >= 500) return fallback;
  const message: unknown = error.error?.message;
  if (Array.isArray(message)) return message.join('. ');
  return typeof message === 'string' && message ? message : fallback;
}
