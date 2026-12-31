// ============================================
// USER MODEL
// ============================================
/** El usuario de la sesión, como lo entrega GET /auth/me. */
export interface User {
  id: string;
  email: string;
  fullName: string;
  role: string;
  permissions: string[];
}

// ============================================
// CATEGORY MODEL
// ============================================
export interface Category {
  id?: string;
  name: string;
  description?: string;
  imageUrl?: string;
  active: boolean;
  /** Con qué empiezan sus códigos: ANI. Vacío: sale del nombre. */
  skuPrefix?: string;
  /** Ganancia sobre el costo para sugerir el precio; null, la de la tienda. */
  markupPercent?: number | null;
}

// ============================================
// PRODUCT MODEL
// ============================================
export interface KitPiece {
  variantId: string;
  sku: string;
  name: string;
  quantity: number;
}

export interface ProductVariant {
  id: string;
  code: string;
  name: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  valueIds: string[];
  components: KitPiece[];
}

export interface Product {
  id?: string;
  type: 'simple' | 'variant' | 'service' | 'bundle';
  /** Lo que se vende. Un producto simple o un kit tiene una sola. */
  variants: ProductVariant[];
  code: string; // El de la variante principal, igual que el precio y el costo
  name: string;
  description: string;
  price: number;
  cost: number; // Cost price for profit calculation
  stock: number;
  minStock?: number; // Minimum stock level for alerts
  categoryId: string; // Reference to Category
  categoryName: string; // Denormalized for quick access
  imageUrl?: string;
  supplierId?: string; // Reference to Supplier
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}
