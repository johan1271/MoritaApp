# MoritaApp Design System

Sistema de diseño modular para la aplicación MoritaApp.

## 📁 Estructura de Archivos

```
src/styles/
├── _variables.scss        # Archivo principal que importa todos los demás
├── _colors.scss          # Paleta de colores y temas
├── _typography.scss      # Fuentes, tamaños y estilos de texto
├── _spacing.scss         # Espaciados y border radius
├── _shadows.scss         # Sombras y elevación
├── _transitions.scss     # Transiciones y animaciones
├── _breakpoints.scss     # Media queries y responsive
└── _mixins.scss          # Mixins utilitarios
```

## 🎨 Sistema de Variables

### Variables SCSS (`$`) vs CSS Custom Properties (`--`)

Este proyecto usa **ambos sistemas** para aprovechar lo mejor de cada uno:

#### **Variables SCSS (`$`)**
✅ Útiles para:
- Cálculos en tiempo de compilación
- Uso en mixins y funciones
- Valores que no cambian en runtime
- Mejora de organización del código

```scss
$primary-pink: #F995D3;
$spacing-md: 1rem;
```

#### **CSS Custom Properties (`--`)**
✅ Mejores para:
- **Theming dinámico** (cambiar tema en runtime)
- **Cascada y herencia** del DOM
- **Manipulación con JavaScript**
- Sobrescritura en componentes específicos

```scss
:root {
  --color-primary: #{$primary-pink};
  --spacing-md: #{$spacing-md};
}
```

## 🚀 Cómo Usar

### Opción 1: Variables SCSS (Recomendado para estilos estáticos)
```scss
@import 'path/to/styles/variables';

.my-component {
  background: $primary-pink;
  padding: $spacing-md;
  border-radius: $radius-lg;
  box-shadow: $shadow-lg;
}
```

### Opción 2: CSS Custom Properties (Recomendado para theming)
```scss
.my-component {
  background: var(--color-primary);
  padding: var(--spacing-md);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
}
```

### Opción 3: Usando Mixins
```scss
@import 'path/to/styles/variables';

.my-card {
  @include card-base;
  @include card-hover;
}

.my-button {
  @include button-primary;
}

.my-input {
  @include input-base;
  
  &.error {
    @include input-error;
  }
}
```

## 📦 Ejemplos de Uso

### Colores
```scss
// SCSS Variables
background: $primary-pink;
color: $text-primary;

// CSS Custom Properties
background: var(--color-primary);
color: var(--text-primary);
```

### Responsive Design
```scss
@import 'path/to/styles/variables';

.my-component {
  padding: $spacing-xl;
  
  @include md {
    padding: $spacing-lg;
  }
  
  @include sm {
    padding: $spacing-md;
  }
}
```

### Animaciones
```scss
.fade-in {
  animation: fadeIn 0.3s ease-out;
}

.slide-up {
  animation: slideUp 0.4s ease-out;
}
```

## 🎯 Ventajas de esta Arquitectura

1. **Modularidad**: Cada aspecto del diseño en su propio archivo
2. **Flexibilidad**: Variables SCSS + CSS Custom Properties
3. **Mantenibilidad**: Cambios centralizados
4. **Reutilización**: Mixins listos para usar
5. **Theming**: Fácil cambio de temas con CSS custom properties
6. **Performance**: Solo importas lo que necesitas

## 💡 Tips

- Usa `$variables` para valores estáticos
- Usa `var(--variables)` para valores que puedan cambiar
- Siempre importa `_variables.scss` que incluye todo
- Los mixins facilitan la consistencia entre componentes
