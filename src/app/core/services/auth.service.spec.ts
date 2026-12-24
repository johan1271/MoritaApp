import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { environment } from '@environments/environment';
import { firstValueFrom } from 'rxjs';
import { authInterceptor } from '../interceptors/auth.interceptor';
import { AuthService } from './auth.service';

const API = environment.apiUrl;
const KEY = 'morita.refresh';
const ana = { id: '1', email: 'ana@x.co', fullName: 'Ana', role: 'cashier', permissions: ['catalog.view'] };

describe('Sesión', () => {
  let auth: AuthService;
  let http: HttpClient;
  let api: HttpTestingController;
  const router = { navigate: jasmine.createSpy('navigate') };

  /** Espera a que la petición salga: el candado entre pestañas es asíncrono. */
  const next = async (path: string) => {
    for (let i = 0; i < 100; i++) {
      const [req] = api.match(`${API}${path}`);
      if (req) return req;
      await new Promise((r) => setTimeout(r, 5));
    }
    throw new Error(`No se pidió ${path}`);
  };
  const login = async () => {
    const done = auth.login('ana@x.co', 'secreta');
    (await next('/auth/token')).flush({ accessToken: 'a1', refreshToken: 'r1' });
    (await next('/auth/me')).flush(ana);
    await done;
  };

  beforeEach(() => {
    localStorage.removeItem(KEY);
    router.navigate.calls.reset();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: router },
      ],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpClient);
    api = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    api.verify();
    localStorage.removeItem(KEY);
  });

  it('inicia sesión, carga permisos y firma las peticiones', async () => {
    await login();
    expect(auth.isLoggedIn()).toBeTrue();
    expect(auth.can('catalog.view')).toBeTrue();
    expect(auth.can('catalog.manage')).toBeFalse();
    const res = firstValueFrom(http.get(`${API}/categories`));
    const req = await next('/categories');
    expect(req.request.headers.get('Authorization')).toBe('Bearer a1');
    req.flush([]);
    await res;
  });

  it('no envía el token a otros sitios', async () => {
    await login();
    http.get('https://otro.example/x').subscribe();
    const req = api.expectOne('https://otro.example/x');
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush({});
  });

  it('con el token vencido renueva una sola vez y repite las peticiones', async () => {
    await login();
    const both = Promise.all(
      ['/a', '/b'].map((p) => firstValueFrom(http.get(API + p))),
    );
    for (const p of ['/a', '/b'])
      (await next(p)).flush(null, { status: 401, statusText: 'Unauthorized' });
    (await next('/auth/token/refresh')).flush({ accessToken: 'a2', refreshToken: 'r2' });
    for (const p of ['/a', '/b']) {
      const retry = await next(p);
      expect(retry.request.headers.get('Authorization')).toBe('Bearer a2');
      retry.flush(p);
    }
    expect(await both).toEqual(['/a', '/b']);
    expect(localStorage.getItem(KEY)).toBe('r2');
  });

  it('si la sesión ya no sirve, la cierra y va al login', async () => {
    await login();
    const res = firstValueFrom(http.get(`${API}/a`)).catch((e) => e.status);
    (await next('/a')).flush(null, { status: 401, statusText: 'Unauthorized' });
    (await next('/auth/token/refresh')).flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(await res).toBe(401);
    expect(auth.isLoggedIn()).toBeFalse();
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login']);
  });

  it('sin conexión al abrir, no pierde la sesión guardada', async () => {
    localStorage.setItem(KEY, 'r1');
    const done = auth.restore();
    (await next('/auth/token/refresh')).error(new ProgressEvent('error'));
    await done;
    expect(auth.isLoggedIn()).toBeFalse();
    expect(localStorage.getItem(KEY)).toBe('r1');
  });
});
