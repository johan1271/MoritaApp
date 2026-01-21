import { Product } from "../models";
import { BaseMapper } from "./base.mapper";


export interface ExternalProduct {
  id?: string;
  code: string; // Unique product code 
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
  createdAt: any;
  updatedAt: any;
}

export class ProductMapper extends BaseMapper<Product, ExternalProduct> {

  fromExternal(data: ExternalProduct): Product {
    return {
      id: data.id,
      code: data.code || '',
      name: data.name || '',
      description: data.description || '',
      price: data.price || 0,
      cost: data.cost || 0,
      stock: data.stock || 0,
      minStock: data.minStock || 0,
      categoryId: data.categoryId || '',
      categoryName: data.categoryName || '',
      imageUrl: data.imageUrl || '',
      supplierId: data.supplierId || '',
      active: data.active ?? true,
      createdAt: this.toDate(data.createdAt),
      updatedAt: this.toDate(data.updatedAt)
    };
  }

  toExternal(product: Partial<Product>): Partial<ExternalProduct> {
    return this.removeFields(product as any, ['id', 'createdAt', 'updatedAt']);
  }
}