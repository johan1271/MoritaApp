import { Sale, SaleItem } from '../models';
import { BaseMapper } from './base.mapper';
import { Timestamp } from '@angular/fire/firestore';

/**
 * External data structure from Firestore
 */
interface ExternalSale {
  id?: string;
  saleNumber: string;
  customerId?: string;
  customerName?: string;
  items: ExternalSaleItem[];
  subtotal: number;
  tax?: number;
  taxRate?: number;
  discount?: number;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  notes?: string;
  date?: any; // Can be Timestamp or Date
  saleDate: any; // Can be Timestamp or Date
  userId: string;
  userName?: string;
  createdAt: any; // Can be Timestamp or Date
}

interface ExternalSaleItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  subtotal: number;
  tax?: number;
  total?: number;
}

/**
 * Sale Mapper
 * Converts between Firestore data and internal Sale models
 */
export class SaleMapper extends BaseMapper<Sale, ExternalSale> {
  
  /**
   * Converts external Firestore data to internal Sale model
   * @param data - External sale data from Firestore
   * @returns Internal Sale model
   */
  fromExternal(data: ExternalSale): Sale {
    return {
      id: data.id,
      saleNumber: data.saleNumber,
      customerId: data.customerId,
      customerName: data.customerName,
      items: this.mapSaleItems(data.items),
      subtotal: data.subtotal,
      tax: data.tax,
      taxRate: data.taxRate,
      discount: data.discount,
      total: data.total,
      paymentMethod: data.paymentMethod as 'cash' | 'card' | 'transfer' | 'credit',
      paymentStatus: data.paymentStatus as 'paid' | 'pending' | 'partial',
      status: data.status as 'completed' | 'pending' | 'cancelled',
      notes: data.notes,
      date: this.toDate(data.saleDate || data.date),
      saleDate: this.toDate(data.saleDate || data.date),
      userId: data.userId,
      userName: data.userName,
      createdAt: this.toDate(data.createdAt)
    };
  }

  /**
   * Converts internal Sale model to external Firestore format
   * Removes auto-generated fields (id, createdAt)
   * @param model - Internal Sale model (can be partial)
   * @returns External sale data ready for Firestore
   */
  toExternal(model: Partial<Sale>): Partial<ExternalSale> {
    const external: any = {
      ...model
    };

    // Convert Date to Timestamp for Firestore
    if (model.saleDate) {
      external.saleDate = Timestamp.fromDate(model.saleDate);
    }
    
    if (model.date) {
      external.date = Timestamp.fromDate(model.date);
    }

    if (model.createdAt) {
      external.createdAt = Timestamp.fromDate(model.createdAt);
    }

    // Remove fields that shouldn't be sent to Firestore on create
    // (id is handled by Firestore, createdAt is set by server)
    if (!model.id) {
      delete external.id;
    }

    return external;
  }

  /**
   * Prepares a Sale for creation in Firestore
   * Removes id and sets timestamps
   * @param sale - Sale to prepare
   * @returns Sale data ready for Firestore addDoc
   */
  toExternalForCreate(sale: Omit<Sale, 'id' | 'createdAt'>): any {
    const external = this.toExternal(sale);
    delete external.id;
    external.createdAt = Timestamp.now();
    
    // Ensure saleDate is set
    if (!external.saleDate) {
      external.saleDate = Timestamp.now();
    }
    
    // Ensure date is set (alias for saleDate)
    if (!external.date) {
      external.date = external.saleDate;
    }

    return external;
  }

  /**
   * Prepares a Sale for update in Firestore
   * Removes id and auto-generated fields
   * @param sale - Partial sale data to update
   * @returns Sale data ready for Firestore updateDoc
   */
  toExternalForUpdate(sale: Partial<Sale>): any {
    const external = this.toExternal(sale);
    
    // Remove fields that shouldn't be updated
    delete external.id;
    delete external.createdAt;
    delete external.saleNumber; // Sale number should not change

    return external;
  }

  /**
   * Maps external sale items to internal format
   * @param items - External sale items
   * @returns Internal sale items
   */
  private mapSaleItems(items: ExternalSaleItem[]): SaleItem[] {
    return items.map(item => ({
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      discount: item.discount,
      subtotal: item.subtotal,
      tax: item.tax,
      total: item.total
    }));
  }

  /**
   * Validates sale data before creation
   * @param sale - Sale to validate
   * @throws Error if validation fails
   */
  validateForCreate(sale: Partial<Sale>): void {
    const requiredFields = ['items', 'total', 'paymentMethod', 'status', 'userId'];
    this.validateRequiredFields(sale, requiredFields);

    if (!sale.items || sale.items.length === 0) {
      throw new Error('La venta debe tener al menos un producto');
    }

    if (sale.total === undefined || sale.total <= 0) {
      throw new Error('El total de la venta debe ser mayor a 0');
    }

    // Validate items
    sale.items.forEach((item, index) => {
      if (!item.productId || !item.productName) {
        throw new Error(`Item ${index + 1}: productId y productName son requeridos`);
      }
      if (item.quantity <= 0) {
        throw new Error(`Item ${index + 1}: la cantidad debe ser mayor a 0`);
      }
      if (item.unitPrice < 0) {
        throw new Error(`Item ${index + 1}: el precio unitario no puede ser negativo`);
      }
    });
  }

  /**
   * Calculates totals for a sale
   * @param items - Sale items
   * @param taxRate - Tax rate percentage (default 0)
   * @param discount - Discount amount (default 0)
   * @returns Object with subtotal, tax, and total
   */
  calculateTotals(items: SaleItem[], taxRate: number = 0, discount: number = 0): {
    subtotal: number;
    tax: number;
    total: number;
  } {
    const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
    const tax = subtotal * (taxRate / 100);
    const total = subtotal + tax - discount;

    return {
      subtotal: Math.round(subtotal * 100) / 100, // Round to 2 decimals
      tax: Math.round(tax * 100) / 100,
      total: Math.round(total * 100) / 100
    };
  }
}
