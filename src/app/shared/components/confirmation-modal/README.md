# Confirmation Modal Component

Componente modal reutilizable para confirmaciones con iconos y diferentes variantes visuales.

## Uso Básico

```typescript
import { ConfirmationModalComponent } from '../../shared/components/confirmation-modal/confirmation-modal.component';
import { Trash2 } from 'lucide-angular'; // O cualquier otro icono

// En tu componente
showModal = signal(false);

onDelete() {
  this.showModal.set(true);
}

onConfirm() {
  // Ejecutar acción
  this.showModal.set(false);
}

onCancel() {
  this.showModal.set(false);
}
```

```html
<app-confirmation-modal
  [isOpen]="showModal()"
  [title]="'Eliminar Item'"
  [message]="'¿Estás seguro? Esta acción no se puede deshacer.'"
  [confirmText]="'Eliminar'"
  [cancelText]="'Cancelar'"
  [variant]="'danger'"
  [icon]="Trash2"
  (confirm)="onConfirm()"
  (cancel)="onCancel()"
/>
```

## Propiedades

| Propiedad | Tipo | Default | Descripción |
|-----------|------|---------|-------------|
| `isOpen` | `boolean` | `false` | Controla la visibilidad del modal |
| `title` | `string` | `'Confirmar Acción'` | Título del modal |
| `message` | `string` | `'¿Estás seguro...'` | Mensaje de confirmación (soporta `\n` para saltos de línea) |
| `confirmText` | `string` | `'Confirmar'` | Texto del botón de confirmación |
| `cancelText` | `string` | `'Cancelar'` | Texto del botón de cancelación |
| `variant` | `'danger' \| 'warning' \| 'info' \| 'success'` | `'warning'` | Estilo visual del modal |
| `icon` | `LucideIconData \| null` | `null` | Icono personalizado (usa icono por defecto según variant si es null) |

## Eventos

| Evento | Descripción |
|--------|-------------|
| `(confirm)` | Se emite cuando el usuario confirma la acción |
| `(cancel)` | Se emite cuando el usuario cancela (botón cancelar, X, o click fuera) |

## Variantes

### Danger (Rojo)
Para acciones destructivas e irreversibles.
```html
[variant]="'danger'"
```
Icono por defecto: `XCircle`

### Warning (Naranja)
Para acciones que requieren precaución pero son reversibles.
```html
[variant]="'warning'"
```
Icono por defecto: `AlertTriangle`

### Info (Azul)
Para confirmaciones informativas.
```html
[variant]="'info'"
```
Icono por defecto: `Info`

### Success (Verde)
Para confirmaciones positivas.
```html
[variant]="'success'"
```
Icono por defecto: `CheckCircle`

## Ejemplos

### Eliminación Permanente
```html
<app-confirmation-modal
  [isOpen]="showDeleteModal()"
  [title]="'Eliminar Permanentemente'"
  [message]="'Esta acción no se puede deshacer. ¿Continuar?'"
  [confirmText]="'Eliminar'"
  [variant]="'danger'"
  (confirm)="onPermanentDelete()"
  (cancel)="onCancelDelete()"
/>
```

### Desactivación (Soft Delete)
```html
<app-confirmation-modal
  [isOpen]="showDisableModal()"
  [title]="'Desactivar Item'"
  [message]="'El item quedará oculto pero podrás reactivarlo después.'"
  [confirmText]="'Desactivar'"
  [variant]="'warning'"
  (confirm)="onDisable()"
  (cancel)="onCancel()"
/>
```

### Confirmación de Cambios
```html
<app-confirmation-modal
  [isOpen]="showSaveModal()"
  [title]="'Guardar Cambios'"
  [message]="'¿Deseas guardar los cambios realizados?'"
  [confirmText]="'Guardar'"
  [variant]="'success'"
  (confirm)="onSave()"
  (cancel)="onCancel()"
/>
```

## Características

- ✨ Animaciones suaves (fade in, slide up)
- 🎨 4 variantes de color con iconos por defecto
- 📱 Responsive (mobile-friendly)
- ♿ Accesible (teclado, aria-labels)
- 🔒 Click fuera del modal para cancelar
- ✖️ Botón de cerrar en esquina superior
- 🎯 Iconos animados según variante
- 📝 Soporte para mensajes multilínea con `\n`

## Notas

- El modal usa `z-index: 2000` para estar sobre otros elementos
- Los botones se apilan en vertical en pantallas pequeñas (<480px)
- El orden de los botones en móvil es: Confirmar arriba, Cancelar abajo
- El mensaje soporta saltos de línea con `\n` en el string
