# Sistema de diseño

Todo lo que se ve en la app sale de `src/app/ui`. Para verlo junto: `npm start` y abrir
<http://localhost:4200/design-system> (solo existe en desarrollo).

## Cómo está armado

Atomic Design simplificado. Cada nivel usa solo los de arriba:

| Nivel | Dónde | Qué hay |
| --- | --- | --- |
| Tokens | `src/styles/_tokens.scss` | Colores, letra, espacios, radios |
| Átomos | `ui/atoms` | `ui-button`, `ui-input`, `ui-number`, `ui-select`, `ui-checkbox`, `ui-badge`, `a[uiLink]` |
| Moléculas | `ui/molecules` | `ui-field`, `ui-date`, `ui-notice`, `ui-panel`, `ui-metrics`, `ui-tabs`, `ui-nav-tabs`, `ui-search-box`, `ui-pagination`, `ui-empty`, `ui-actions`, `ui-item`, `ui-thumbnail`, `ui-disclosure`, `ui-photo-button` |
| Organismos | `ui/organisms` | `ui-page`, `ui-table`, `ui-modal`, `ui-confirm-modal`, `ui-image-selector` |
| Negocio | `shared/components` | Lo que sabe de productos, caja o permisos: buscador de productos, menú, gráfica… |
| Pantallas | `features` | Juntan lo anterior |

## Reglas

- En una pantalla no se escribe `<button>`, `<input>`, `<select>`, `<textarea>` ni `<table>`: se usa el componente.
- Ningún color ni tamaño suelto: siempre un token. Si falta uno, se agrega en `_tokens.scss`.
- `src/app/ui` no conoce el negocio: no llama la API ni importa de `core` o `features`.
- Un componente por archivo: si dos llevan `styles` en el mismo, al compilar a veces se cruzan.
- Un componente nuevo se exporta en `ui/index.ts` y se agrega al catálogo.
- El espacio entre elementos lo ponen el contenedor o `.stack`, `.row`, `.filters`, `.form-grid` y `.columns`, no márgenes ni `<br>`.

```ts
import { UI } from '@ui';
@Component({ imports: [UI], … })
```

```html
<ui-field label="Precio" [required]="true" [control]="form.controls.price">
  <ui-number formControlName="price" />
</ui-field>
```

Los campos sirven con formularios reactivos, con `ngModel` o con `[value]`. Avisan con cada tecla en
`(valueChange)` y al terminar de escribir en `(committed)`.

`ui-date` entrega `AAAA-MM-DD`, o `''` si está vacía, como el campo de fecha del navegador. Se ajusta con
`min`, `max`, `clearable`, `weekStart` y `placeholder`.

`ui-select` abre un menú propio: se puede teclear para buscar, sin importar las tildes. Las listas y el calendario usan
`atoms/popover.scss` y el `popover` del navegador; no hace falta el overlay de Angular CDK.

## Color

- `brand-200` a `brand-600` son los rosas originales; `700` a `900` son nuevos, para que el texto se lea.
- `brand-700` es la acción principal y lo elegido. Un solo botón principal por pantalla o ventana.
- Verde, ámbar y rojo son solo para estados, y siempre con palabras: el color no va solo.
- Texto con contraste de 4,5 a 1 como mínimo. `brand-500` y más claros no llevan texto blanco.

## Letra

Figtree, servida por la app (`@fontsource-variable/figtree`, licencia OFL). Para cambiarla: `--font`
en los tokens y el archivo en `angular.json`. Las cifras de tablas y totales usan `tabular-nums`.
