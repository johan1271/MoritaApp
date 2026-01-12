# Guía Rápida - Lucide Icons en Angular

## 🚀 Uso en Componentes

### Ejemplo 1: Login Component (con iconos)

```typescript
import { Component } from '@angular/core';
import { LucideAngularModule, Mail, Lock, LogIn } from 'lucide-angular';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <i-lucide [img]="Mail" class="icon"></i-lucide>
    <i-lucide [img]="Lock" [size]="20"></i-lucide>
    <i-lucide [img]="LogIn" [strokeWidth]="2"></i-lucide>
  `
})
export class LoginComponent {
  readonly Mail = Mail;
  readonly Lock = Lock;
  readonly LogIn = LogIn;
}
```

### Ejemplo 2: Product Form (con iconos de inventario)

```typescript
import { Component } from '@angular/core';
import { LucideAngularModule, Package, DollarSign, ShoppingCart } from 'lucide-angular';

@Component({
  selector: 'app-product-form',
  imports: [LucideAngularModule],
  template: `
    <i-lucide [img]="Package"></i-lucide>
    <i-lucide [img]="DollarSign" [color]="'green'"></i-lucide>
  `
})
export class ProductFormComponent {
  readonly Package = Package;
  readonly DollarSign = DollarSign;
  readonly ShoppingCart = ShoppingCart;
}
```

## 🎨 Propiedades del Componente

```html
<i-lucide 
  [img]="IconName"           <!-- Icono a usar -->
  [size]="24"                <!-- Tamaño (default: 24) -->
  [strokeWidth]="2"          <!-- Grosor líneas (default: 2) -->
  [color]="'#667eea'"        <!-- Color del icono -->
  [absoluteStrokeWidth]="true"  <!-- Stroke width absoluto -->
  class="my-icon"            <!-- Clases CSS personalizadas -->
>
</i-lucide>
```

## 📦 Iconos Recomendados para tu App

### Auth / Login
- `Mail`, `Lock`, `LogIn`, `LogOut`, `User`, `UserPlus`, `Eye`, `EyeOff`

### Inventario
- `Package`, `PackageSearch`, `PackagePlus`, `PackageMinus`, `Archive`

### Ventas
- `ShoppingCart`, `DollarSign`, `CreditCard`, `Receipt`, `TrendingUp`

### Categorías
- `Tag`, `Tags`, `FolderOpen`, `Grid`, `List`

### Clientes
- `Users`, `UserCircle`, `UserCheck`, `Contact`

### Proveedores
- `Truck`, `Building`, `Store`, `Factory`

### Acciones Generales
- `Plus`, `Edit`, `Trash2`, `Save`, `X`, `Check`, `Search`
- `ChevronLeft`, `ChevronRight`, `ChevronDown`, `ChevronUp`
- `MoreVertical`, `MoreHorizontal`, `Settings`, `Filter`

### Alertas/Notificaciones
- `AlertCircle`, `AlertTriangle`, `CheckCircle`, `Info`, `XCircle`

### Navegación
- `Home`, `Menu`, `X` (cerrar menu), `ArrowLeft`, `ArrowRight`

## 🎯 Estilos CSS Recomendados

```scss
// En tu archivo de variables o global
.icon {
  display: inline-block;
  vertical-align: middle;
  
  &-sm { width: 16px; height: 16px; }
  &-md { width: 20px; height: 20px; }
  &-lg { width: 24px; height: 24px; }
  &-xl { width: 32px; height: 32px; }
}

// Colores de iconos con tus variables
.icon-primary { color: $primary-pink; }
.icon-secondary { color: $secondary-purple; }
.icon-success { color: $success; }
.icon-error { color: $error; }
.icon-warning { color: $warning; }
```

## 🔗 Recursos

- Ver todos los iconos: https://lucide.dev/icons/
- Documentación: https://github.com/lucide-icons/lucide/tree/main/packages/lucide-angular

## ⚡ Ventajas

✅ Solo importas los iconos que usas (tree-shaking)
✅ Bundle size optimizado automáticamente
✅ No necesitas cargar fuentes externas
✅ TypeScript nativo con autocompletado
✅ Personalización completa con props
