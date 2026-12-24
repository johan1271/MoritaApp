# MoritaApp

Admin de inventario y ventas de la tienda, en Angular 19. Los datos vienen de la API
[morita-api](https://github.com/johan1271/morita-api) (NestJS + Postgres).

## Estado de la migración de Firebase a la API

| Pantalla | Fuente |
| --- | --- |
| Inicio de sesión, categorías, productos | API |
| Clientes, proveedores, ventas | Pendiente: fuera del menú hasta conectarlas |

La API todavía no recibe imágenes ni proveedores, por eso esos campos no están en los formularios.

> **No fusionar `develop` en `master` todavía.** `master` publica la app en Firebase Hosting y
> perdería las pantallas pendientes.

## Desarrollo

Requiere Node 22 o superior y la API corriendo en `http://localhost:3000`:

```bash
# en morita-api
npm run db:up
npm run start:dev

# en este repo
npm install
npm start        # http://localhost:4200
```

El usuario de desarrollo es el `SEED_ADMIN_*` del `.env` de la API. La dirección de la API está
en `src/environments/`; esos archivos van en el repo porque no llevan secretos.

| Comando | Para qué |
| --- | --- |
| `npm start` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm test -- --watch=false --browsers=ChromeHeadless` | Pruebas, como en el CI |

## Cómo funciona

- **Sesión**: el access token (15 min) vive en memoria y el refresh token en `localStorage`. El
  interceptor firma las peticiones, renueva el token vencido y repite la petición. Las pestañas se
  turnan para renovar, porque la API cierra la sesión si un refresh token se usa dos veces.
- **Permisos**: `auth.can('catalog.manage')` oculta botones; quien decide es la API.
- **Existencias**: no se escriben directo. Lo inicial entra como mercancía con su costo; corregir
  la cantidad registra un conteo. Todo queda en el kardex.
- **Costo**: es el promedio de las entradas; solo se escribe cuando no hay existencias.

```
src/app/
├── core/      # sesión, guards, interceptor, servicios de la API
├── features/  # una carpeta por pantalla
└── shared/    # componentes reutilizables
```
