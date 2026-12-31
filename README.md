# MoritaApp

Admin de inventario y ventas de la tienda, en Angular 19. Los datos vienen de la API
[morita-api](https://github.com/johan1271/morita-api) (NestJS + Postgres).

Todas las pantallas usan la API; Firebase ya no se usa en el código. Solo queda su Hosting, donde
`master` publica la app.

> **No fusionar `develop` en `master` todavía.** Eso publica la app, y falta alojar la API en un
> servidor y actualizar el flujo de publicación.

## Pantallas

| Pantalla | Qué hace |
| --- | --- |
| Vender | De contado o fiado (hasta 6 cuotas, con recargo opcional), con uno o varios medios de pago |
| Ventas | Historial, anulaciones, devoluciones y cambios |
| Caja | Apertura, entradas y salidas de efectivo, cierre y diferencias |
| Productos | Simples, con variantes (color, talla…) o kits; categorías y atributos. Sugiere código y precio, y permite crear varios a la vez |
| Clientes | Cupo para fiarles, deuda, cuotas y abonos |
| Proveedores | Datos de contacto y plazo de pago |
| Reportes | Ventas y utilidad, más vendidos, cartera e inventario |
| Ajustes | Datos de la tienda, recibo (tirilla u hoja) y plazo de devoluciones |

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
- **Kits**: no tienen existencias propias; alcanza para lo que permita su pieza más escasa.
- **Costo**: es el promedio de las entradas; solo se escribe cuando no hay existencias.

```
src/app/
├── core/      # sesión, guards, interceptor, servicios de la API
├── features/  # una carpeta por pantalla
├── shared/    # componentes que saben del negocio: buscador de productos, menú…
└── ui/        # sistema de diseño: botones, campos, tablas, ventanas…
```

Cómo se usa y se amplía el sistema de diseño: [DESIGN.md](DESIGN.md).
