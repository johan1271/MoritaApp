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

// ============================================
// SALE MODEL
// ============================================
export interface Sale {
  id?: string;
  saleNumber: string; // Unique sale number (e.g., "VTA-2024-0001")
  customerId?: string; // Reference to Customer
  customerName?: string; // Denormalized
  items: SaleItem[];
  subtotal: number;
  tax?: number; // Tax amount
  taxRate?: number; // Tax rate percentage
  discount?: number; // Discount amount
  total: number;
  paymentMethod: 'cash' | 'card' | 'transfer' | 'credit';
  paymentStatus: 'paid' | 'pending' | 'partial';
  status: 'completed' | 'pending' | 'cancelled'; // Overall sale status
  notes?: string;
  date: Date; // Alias for saleDate (for convenience)
  saleDate: Date;
  userId: string; // User who made the sale
  userName?: string; // Denormalized
  createdAt: Date;
}

export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  discount?: number; // Discount per item
  subtotal: number; // quantity * unitPrice - discount
  tax?: number;
  total?: number; // Made optional for flexibility
}
