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
}

// ============================================
// PRODUCT MODEL
// ============================================
export interface Product {
  id?: string;
  variantId?: string; // Variante principal: la que lleva código, precio y existencias
  variantCount?: number;
  code: string; // Unique product code or SKU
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
