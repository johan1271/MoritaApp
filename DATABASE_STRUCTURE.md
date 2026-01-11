# 📊 Estructura de Base de Datos Firestore - MoritaApp

## 📌 Resumen General

Esta aplicación utiliza **Cloud Firestore** como base de datos NoSQL. A continuación se detalla la estructura de cada colección y las relaciones entre ellas.

---

## 🗂️ Colecciones Principales

### 1. **users** 👤
Almacena información de los usuarios del sistema.

```typescript
{
  uid: string,                    // ID único de Firebase Auth
  email: string,                  // Email del usuario
  displayName?: string,           // Nombre para mostrar
  photoURL?: string,              // URL de foto de perfil
  role?: 'admin' | 'employee' | 'viewer',  // Rol del usuario
  createdAt?: Date               // Fecha de creación
}
```

**Caso de uso:** Control de acceso, auditoría de operaciones

---

### 2. **categories** 📂
Categorías para organizar productos.

```typescript
{
  id?: string,                   // ID auto-generado
  name: string,                  // Nombre de la categoría
  description?: string,          // Descripción
  imageUrl?: string,             // Imagen de la categoría
  active: boolean,               // Si está activa
  createdAt: Date,              // Fecha de creación
  updatedAt: Date               // Última actualización
}
```

**Ejemplos:** "Electrónicos", "Ropa", "Alimentos", "Bebidas"

**Índices recomendados:**
- `active` + `name` (para búsquedas rápidas)

---

### 3. **products** 📦
Inventario de productos disponibles para venta.

```typescript
{
  id?: string,                   // ID auto-generado
  name: string,                  // Nombre del producto
  description: string,           // Descripción
  price: number,                 // Precio de venta
  cost?: number,                 // Costo de adquisición
  stock: number,                 // Cantidad disponible
  minStock?: number,             // Stock mínimo (alerta)
  categoryId: string,            // Referencia a categories
  categoryName: string,          // Denormalizado para consultas rápidas
  imageUrl?: string,             // Imagen del producto
  supplierId?: string,           // Referencia a suppliers
  active: boolean,               // Si está disponible
  createdAt: Date,              // Fecha de creación
  updatedAt: Date               // Última actualización
}
```

**Índices recomendados:**
- `categoryId` + `active`
- `active` + `stock` (para productos con bajo stock)
- `sku` (único)
- `barcode` (único si se usa)

**Reglas de negocio:**
- `cost` < `price` (para garantizar ganancia)
- Alerta cuando `stock` <= `minStock`
- `categoryName` se actualiza automáticamente cuando cambia la categoría

---

### 4. **customers** 👥
Clientes que realizan compras.

```typescript
{
  id?: string,                   // ID auto-generado
  name: string,                  // Nombre del cliente
  email?: string,                // Email
  phone?: string,                // Teléfono
  address?: string,              // Dirección
  city?: string,                 // Ciudad
  lastPurchaseDate?: Date,       // Última compra
  active: boolean,               // Cliente activo
  createdAt: Date,              // Fecha de creación
  updatedAt: Date               // Última actualización
}
```

**Índices recomendados:**
- `type` + `active`
- `email` (único si se requiere)
- `totalPurchases` (descendente, para clientes VIP)

**Reglas de negocio:**
- `totalPurchases` se actualiza automáticamente con cada venta
- Permite identificar clientes frecuentes

---

### 5. **suppliers** 🏭
Proveedores de productos.

```typescript
{
  id?: string,                   // ID auto-generado
  name: string,                  // Nombre del proveedor
  website?: string,              // Sitio web
  createdAt: Date,              // Fecha de creación
  updatedAt: Date               // Última actualización
}
```

**Índices recomendados:**
- `active` + `name`

---

### 6. **sales** 💰
Registro de ventas realizadas.

```typescript
{
  id?: string,                   // ID auto-generado
  saleNumber: string,            // Número único de venta (ej: "VTA-2024-0001")
  customerId?: string,           // Referencia a customers
  customerName?: string,         // Denormalizado
  items: SaleItem[],             // Array de productos vendidos
  subtotal: number,              // Suma de items antes de impuestos
  tax?: number,                  // Monto de impuestos
  taxRate?: number,              // Porcentaje de impuestos (ej: 19)
  discount?: number,             // Descuento aplicado
  total: number,                 // Total final
  paymentMethod: 'cash' | 'card' | 'transfer' | 'credit',
  paymentStatus: 'paid' | 'pending' | 'partial',
  notes?: string,                // Notas adicionales
  saleDate: Date,               // Fecha de la venta
  userId: string,               // Usuario que realizó la venta
  userName?: string,            // Denormalizado
  createdAt: Date              // Timestamp de creación
}

// SaleItem (subcampo dentro de items[])
{
  productId: string,             // Referencia a products
  productName: string,           // Denormalizado
  quantity: number,              // Cantidad vendida
  unitPrice: number,             // Precio unitario
  discount?: number,             // Descuento por ítem
  subtotal: number,              // quantity * unitPrice - discount
  tax?: number,                  // Impuesto del ítem
  total: number                  // Subtotal + tax
}
```

**Índices recomendados:**
- `saleDate` (descendente, para ventas recientes)
- `customerId` + `saleDate`
- `userId` + `saleDate`
- `paymentStatus` (para ventas pendientes)
- `saleNumber` (único)

**Reglas de negocio:**
- Al crear venta, reduce el stock de cada producto en `items`
- Actualiza `totalPurchases` del cliente
- `saleNumber` se genera automáticamente con formato configurable
- Cálculos: `subtotal = sum(item.subtotal)`, `total = subtotal + tax - discount`

---

### 7. **purchaseOrders** (Opcional) 📝
Órdenes de compra a proveedores para reponer inventario.

```typescript
{
  id?: string,                   // ID auto-generado
  orderNumber: string,           // Número de orden
  supplierId: string,            // Referencia a suppliers
  supplierName: string,          // Denormalizado
  items: PurchaseOrderItem[],    // Array de productos
  total: number,                 // Total
  status: 'pending' | 'received' | 'cancelled',
  orderDate: Date,              // Fecha de pedido
  receivedDate?: Date,          // Fecha de recepción
  userId: string,               // Usuario que creó la orden
  createdAt: Date              // Timestamp
}

// PurchaseOrderItem
{
  productId: string,
  productName: string,
  quantity: number,
  unitCost: number,
  total: number
}
```

**Índices recomendados:**
- `supplierId` + `orderDate`
- `status` + `orderDate`
- `orderNumber` (único)

**Reglas de negocio:**
- Cuando status cambia a 'received', aumenta el stock de productos
- Registra movimiento en `inventoryMovements`

---

### 8. **inventoryMovements** 📊
Registro histórico de cambios en el inventario.

```typescript
{
  id?: string,                   // ID auto-generado
  productId: string,             // Referencia a products
  productName: string,           // Denormalizado
  type: 'sale' | 'purchase' | 'adjustment' | 'return',
  quantity: number,              // + para entradas, - para salidas
  previousStock: number,         // Stock antes del movimiento
  newStock: number,              // Stock después del movimiento
  referenceId?: string,          // ID de sale, purchase, etc.
  notes?: string,                // Notas adicionales
  userId: string,               // Usuario que realizó el movimiento
  createdAt: Date              // Fecha del movimiento
}
```

**Índices recomendados:**
- `productId` + `createdAt`
- `type` + `createdAt`
- `userId` + `createdAt`

**Tipos de movimientos:**
- **sale**: Venta de producto (resta stock)
- **purchase**: Compra a proveedor (suma stock)
- **adjustment**: Ajuste manual de inventario
- **return**: Devolución de cliente (suma stock)

---


## 🔗 Relaciones Entre Colecciones

```
users ──────────┐
                │
                ├──> sales (userId)
                │
                └──> inventoryMovements (userId)

categories ─────> products (categoryId)

suppliers ──────> products (supplierId)
           └────> purchaseOrders (supplierId)

customers ──────> sales (customerId)

products ───────┬──> sales.items[] (productId)
                ├──> purchaseOrders.items[] (productId)
                └──> inventoryMovements (productId)

sales ──────────> inventoryMovements (referenceId)

purchaseOrders ─> inventoryMovements (referenceId)
```

---

## 📈 Estrategias de Desnormalización

Para mejorar el rendimiento, algunos datos se **denormalizan** (duplican):

| Campo Denormalizado | Origen | Destino | Razón |
|---------------------|--------|---------|-------|
| `categoryName` | categories.name | products | Evitar JOIN en listado de productos |
| `customerName` | customers.name | sales | Mostrar ventas sin consulta adicional |
| `productName` | products.name | sales.items | Historial inmutable de ventas |
| `supplierName` | suppliers.name | purchaseOrders | Mostrar órdenes sin consulta adicional |
| `userName` | users.displayName | sales | Auditoría rápida |

**⚠️ Importante:** Cuando se actualiza un dato origen, hay que actualizar también los denormalizados.

---

## 🔐 Reglas de Seguridad Recomendadas

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Helper function to check if user is authenticated
    function isAuthenticated() {
      return request.auth != null;
    }
    
    // Helper function to check if user is admin
    function isAdmin() {
      return isAuthenticated() && 
             get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    
    // Users collection - only admins can read/write
    match /users/{userId} {
      allow read: if isAdmin();
      allow write: if isAdmin();
    }
    
    // Categories - authenticated users can read, only admins can write
    match /categories/{categoryId} {
      allow read: if isAuthenticated();
      allow write: if isAdmin();
    }
    
    // Products - authenticated users can read, admins and employees can write
    match /products/{productId} {
      allow read: if isAuthenticated();
      allow write: if isAdmin();
    }
    
    // Customers - authenticated users can read and write
    match /customers/{customerId} {
      allow read, write: if isAuthenticated();
    }
    
    // Suppliers - authenticated users can read, only admins can write
    match /suppliers/{supplierId} {
      allow read: if isAuthenticated();
      allow write: if isAdmin();
    }
    
    // Sales - authenticated users can read and create
    match /sales/{saleId} {
      allow read, create: if isAuthenticated();
      allow update, delete: if isAdmin();
    }
    
    // Purchase Orders - authenticated users can read, admins can write
    match /purchaseOrders/{orderId} {
      allow read: if isAuthenticated();
      allow write: if isAdmin();
    }
    
    // Inventory Movements - read only, system writes via admin
    match /inventoryMovements/{movementId} {
      allow read: if isAuthenticated();
      allow write: if isAdmin();
    }
    
  }
}
```

---

## 📊 Consultas Comunes

### Top productos más vendidos
```typescript
query(collection(firestore, 'sales'),
  where('saleDate', '>=', startDate),
  orderBy('saleDate', 'desc'),
  limit(100)
)
// Luego procesar items[] en el cliente
```

### Productos con bajo stock
```typescript
query(collection(firestore, 'products'),
  where('active', '==', true),
  where('stock', '<=', minStock),
  orderBy('stock', 'asc')
)
```

### Ventas del día
```typescript
query(collection(firestore, 'sales'),
  where('saleDate', '>=', startOfDay),
  where('saleDate', '<=', endOfDay),
  orderBy('saleDate', 'desc')
)
```

### Clientes VIP
```typescript
query(collection(firestore, 'customers'),
  where('active', '==', true),
  orderBy('totalPurchases', 'desc'),
  limit(10)
)
```

---

## 🚀 Próximos Pasos de Implementación

### Fase 1: Básico ✅
- [x] Users
- [x] Products (con categories básicas)
- [x] Sales (simplificado)

### Fase 2: Mejoras (Actual)
- [x] Categories (colección separada)
- [x] Customers (colección completa)
- [x] Suppliers (nueva colección)
- [ ] Actualizar Products para usar categoryId
- [ ] Actualizar Sales para usar nuevo formato
- [ ] Crear componentes UI para Categories y Customers

### Fase 3: Avanzado
- [ ] Purchase Orders
- [ ] Inventory Movements
- [ ] Reportes y dashboards
- [ ] Alertas de stock bajo

---

## 💡 Recomendaciones Adicionales

1. **Backup periódico**: Configurar exportación automática de Firestore
2. **Índices compuestos**: Crear en Firebase Console según consultas reales
3. **Límites de consulta**: Usar paginación para listas grandes
4. **Caché local**: Firestore ya tiene caché offline automático
5. **Validación**: Implementar validación en frontend y Firestore Rules
6. **Auditoría**: Usar Cloud Functions para logs automáticos de cambios críticos

---

## 📞 Soporte

Para dudas sobre la estructura de datos o implementación, revisar:
- `src/app/core/models/index.ts` - Definiciones TypeScript
- `src/app/core/services/*.service.ts` - Servicios de acceso a datos
- Firebase Console - Estructura real en producción
