# Image Preview Component

Componente modal reutilizable para previsualizar imágenes con controles de zoom, rotación y descarga.

## Uso Básico

```typescript
import { ImagePreviewComponent } from '../../shared/components/image-preview/image-preview.component';

// En tu componente
showPreview = signal(false);
imageUrl = signal('');
imageAlt = signal('');

onImageClick(url: string, alt: string) {
  this.imageUrl.set(url);
  this.imageAlt.set(alt);
  this.showPreview.set(true);
}

onClosePreview() {
  this.showPreview.set(false);
}
```

```html
<!-- Imagen clickeable -->
<img 
  [src]="product.imageUrl" 
  [alt]="product.name"
  (click)="onImageClick(product.imageUrl, product.name)"
  style="cursor: pointer"
/>

<!-- Modal de preview -->
<app-image-preview
  [imageUrl]="imageUrl()"
  [altText]="imageAlt()"
  [isOpen]="showPreview()"
  [showControls]="true"
  [showDownload]="true"
  (close)="onClosePreview()"
/>
```

## Propiedades

| Propiedad | Tipo | Default | Descripción |
|-----------|------|---------|-------------|
| `imageUrl` | `string` | `''` | URL de la imagen a mostrar |
| `altText` | `string` | `'Image preview'` | Texto alternativo para la imagen |
| `isOpen` | `boolean` | `false` | Controla la visibilidad del modal |
| `showControls` | `boolean` | `true` | Muestra los controles de zoom/rotación |
| `showDownload` | `boolean` | `true` | Muestra el botón de descarga |

## Eventos

| Evento | Descripción |
|--------|-------------|
| `(close)` | Se emite cuando el usuario cierra el preview (X, ESC, o click fuera) |

## Características

### 🔍 Controles de Zoom
- **Botones +/-**: Aumentar o reducir zoom (50% - 300%)
- **Rueda del ratón**: Zoom in/out con la rueda del mouse
- **Indicador de nivel**: Muestra el porcentaje de zoom actual

### 🔄 Rotación
- **Botón de rotación**: Gira la imagen 90° en sentido horario
- **Rotación completa**: 0°, 90°, 180°, 270°

### 🖱️ Arrastrar y Mover
- **Drag & Drop**: Cuando el zoom > 100%, puedes arrastrar la imagen
- **Cursor dinámico**: Muestra "grab" cuando es arrastrable
- **Posicionamiento**: La imagen se centra automáticamente al cambiar zoom

### 💾 Descarga
- **Botón de descarga**: Descarga la imagen con su nombre original
- **Configurable**: Puedes ocultar el botón con `[showDownload]="false"`

### ⌨️ Atajos de Teclado
- **ESC**: Cierra el preview
- **Rueda del ratón**: Zoom in/out

### 🎨 UI/UX
- **Fondo oscuro**: Backdrop negro con blur para mejor contraste
- **Animaciones suaves**: Fade in, slide up, zoom
- **Responsive**: Se adapta a móviles
- **Texto de ayuda**: Instrucciones en la parte inferior (desktop)
- **Glass morphism**: Controles con efecto glassmorphism

## Ejemplos de Uso

### Preview Simple
```html
<app-image-preview
  [imageUrl]="'https://example.com/image.jpg'"
  [altText]="'Mi Imagen'"
  [isOpen]="true"
  (close)="onClose()"
/>
```

### Sin Controles
```html
<app-image-preview
  [imageUrl]="imageUrl()"
  [isOpen]="showPreview()"
  [showControls]="false"
  [showDownload]="false"
  (close)="onClosePreview()"
/>
```

### En una Lista de Productos
```typescript
@Component({...})
export class ProductListComponent {
  showImagePreview = signal(false);
  previewImageUrl = signal('');
  previewImageAlt = signal('');

  onImageClick(product: Product) {
    if (product.imageUrl) {
      this.previewImageUrl.set(product.imageUrl);
      this.previewImageAlt.set(product.name);
      this.showImagePreview.set(true);
    }
  }

  onClosePreview() {
    this.showImagePreview.set(false);
  }
}
```

```html
<!-- En el template -->
@for (product of products(); track product.id) {
  <img 
    [src]="product.imageUrl"
    [alt]="product.name"
    class="thumbnail"
    (click)="onImageClick(product)"
  />
}

<app-image-preview
  [imageUrl]="previewImageUrl()"
  [altText]="previewImageAlt()"
  [isOpen]="showImagePreview()"
  (close)="onClosePreview()"
/>
```

### En un Modal de Detalles
```html
@if (showDetails()) {
  <div class="modal">
    <img 
      [src]="selectedItem().imageUrl"
      (click)="openImagePreview()"
      style="cursor: zoom-in"
    />
  </div>
}

<app-image-preview
  [imageUrl]="selectedItem().imageUrl"
  [altText]="selectedItem().name"
  [isOpen]="showImagePreview()"
  (close)="closeImagePreview()"
/>
```

## Personalización CSS

El componente usa las variables del sistema de diseño, pero puedes sobreescribir estilos:

```scss
// Cambiar el color del backdrop
::ng-deep .preview-overlay {
  background: rgba(0, 0, 0, 0.98) !important;
}

// Personalizar controles
::ng-deep .controls {
  background: rgba(255, 255, 255, 0.2) !important;
}
```

## Notas Técnicas

- **z-index**: 3000 (mayor que otros modales como confirmation-modal)
- **Performance**: Usa CSS transforms para animaciones suaves
- **Memoria**: Resetea transform al cerrar para liberar recursos
- **Compatibilidad**: Funciona en todos los navegadores modernos
- **Touch**: Soporte básico para dispositivos táctiles

## Mejoras Futuras (Opcional)

- 🔍 Pinch to zoom en móviles
- 📱 Swipe gestures para galería
- 🎯 Doble click para zoom al 200%
- 🖼️ Soporte para múltiples imágenes (galería)
- ⬅️➡️ Navegación con flechas de teclado
- 🔄 Reset button para volver al estado inicial
- 📐 Fit to screen / Fit to width modes
