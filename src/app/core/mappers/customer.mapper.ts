import { Customer } from '../models';
import { BaseMapper } from './base.mapper';

/**
 * External Customer Model
 * Representa la estructura de datos tal como viene de la fuente externa
 */
export interface ExternalCustomer {
  id?: string;
  name: string;
  email?: string;
  phone?: string;
  taxId?: string;
  type: 'individual' | 'business';
  address?: string;
  city?: string;
  notes?: string;
  totalPurchases?: number;
  lastPurchaseDate?: any; // Timestamp object with toDate() method
  active: boolean;
  createdAt: any; // Timestamp object with toDate() method
  updatedAt: any; // Timestamp object with toDate() method
}

/**
 * Customer Mapper
 * Transforma datos entre fuentes externas y el modelo de dominio de clientes
 */
export class CustomerMapper extends BaseMapper<Customer, ExternalCustomer> {
  /**
   * Convierte datos externos a modelo de cliente
   * Maneja diferentes formatos de fecha que puedan venir de la fuente externa
   */
  fromExternal(data: ExternalCustomer): Customer {
    return {
      id: data.id,
      name: data.name || '',
      email: data.email,
      phone: data.phone,
      taxId: data.taxId,
      type: data.type || 'individual',
      address: data.address,
      city: data.city,
      notes: data.notes,
      totalPurchases: data.totalPurchases ?? 0,
      lastPurchaseDate: data.lastPurchaseDate ? this.toDate(data.lastPurchaseDate) : undefined,
      active: data.active ?? true,
      createdAt: this.toDate(data.createdAt),
      updatedAt: this.toDate(data.updatedAt)
    };
  }

  /**
   * Prepara modelo de cliente para enviar a fuente externa
   * Remueve campos que se manejan automáticamente (id, timestamps)
   */
  toExternal(customer: Partial<Customer>): Partial<ExternalCustomer> {
    return this.removeFields(customer as any, ['id', 'createdAt', 'updatedAt']);
  }
}
