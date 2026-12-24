import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '@environments/environment';
import { User } from '../models';

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

const STORAGE_KEY = 'morita.refresh';
const AUTH_URL = `${environment.apiUrl}/auth`;

/**
 * Sesión contra la API. El access token (15 min) vive solo en memoria; el refresh token se
 * guarda para seguir dentro al recargar y cambia en cada uso.
 */
@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private accessToken: string | null = null;
  private refreshing: Promise<string | null> | null = null;

  private user = signal<User | null>(null);
  currentUserSig = this.user.asReadonly();
  isLoggedIn = computed(() => this.user() !== null);

  constructor() {
    // Cerrar sesión en una pestaña la cierra en todas.
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY && e.newValue === null) this.clear();
    });
  }

  get token(): string | null {
    return this.accessToken;
  }

  can(permission: string): boolean {
    return this.user()?.permissions.includes(permission) ?? false;
  }

  /** Al abrir la app: recupera la sesión guardada, si sigue vigente. */
  async restore(): Promise<void> {
    try {
      if (await this.refresh()) await this.loadUser();
    } catch {
      // Sin conexión: se muestra el login, pero la sesión guardada no se pierde.
    }
  }

  async login(email: string, password: string): Promise<void> {
    this.store(
      await firstValueFrom(
        this.http.post<TokenPair>(`${AUTH_URL}/token`, { email, password }),
      ),
    );
    await this.loadUser();
  }

  async logout(): Promise<void> {
    const refreshToken = localStorage.getItem(STORAGE_KEY);
    this.clear();
    if (!refreshToken) return;
    try {
      await firstValueFrom(
        this.http.post(`${AUTH_URL}/token/revoke`, { refreshToken }),
      );
    } catch {
      // En este equipo la sesión ya quedó cerrada; el token vence solo.
    }
  }

  /**
   * Pide un access token nuevo. Devuelve null si la sesión ya no sirve.
   * Varias peticiones a la vez comparten un solo intento.
   */
  refresh(): Promise<string | null> {
    this.refreshing ??= this.rotate().finally(() => (this.refreshing = null));
    return this.refreshing;
  }

  private rotate(): Promise<string | null> {
    // Una pestaña a la vez: la API cierra la sesión si un refresh token se usa dos veces.
    return navigator.locks.request(STORAGE_KEY, async () => {
      const refreshToken = localStorage.getItem(STORAGE_KEY);
      if (!refreshToken) {
        this.clear();
        return null;
      }
      try {
        const pair = await firstValueFrom(
          this.http.post<TokenPair>(`${AUTH_URL}/token/refresh`, {
            refreshToken,
          }),
        );
        // Si cerraron sesión mientras respondía, no se revive.
        if (localStorage.getItem(STORAGE_KEY) !== refreshToken) return null;
        this.store(pair);
        return pair.accessToken;
      } catch (error) {
        if (error instanceof HttpErrorResponse && error.status === 401) {
          this.clear();
          return null;
        }
        throw error;
      }
    });
  }

  private async loadUser(): Promise<void> {
    this.user.set(
      await firstValueFrom(this.http.get<User>(`${AUTH_URL}/me`)),
    );
  }

  private store(pair: TokenPair): void {
    this.accessToken = pair.accessToken;
    localStorage.setItem(STORAGE_KEY, pair.refreshToken);
  }

  private clear(): void {
    this.accessToken = null;
    localStorage.removeItem(STORAGE_KEY);
    this.user.set(null);
  }
}
