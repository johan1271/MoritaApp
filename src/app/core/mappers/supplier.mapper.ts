import { Supplier } from '../models';
import { BaseMapper } from './base.mapper';

/**
 * External Supplier Model
 * Representa la estructura de datos tal como viene de la fuente externa
 */
export interface ExternalSupplier {
  id?: string;
  name: string;
  email?: string;
  phone?: string;
  website?: string;
  address?: string;
  city?: string;
  country?: string;
  contactPerson?: string;
  notes?: string;
  active: boolean;
  createdAt: any; // Timestamp object with toDate() method
  updatedAt: any; // Timestamp object with toDate() method
}

/**
 * Supplier Mapper
 * Transforma datos entre fuentes externas y el modelo de dominio de proveedores
 */
export class SupplierMapper extends BaseMapper<Supplier, ExternalSupplier> {
  /**
   * Convierte datos externos a modelo de proveedor
   * Maneja diferentes formatos de fecha que puedan venir de la fuente externa
   */
  fromExternal(data: ExternalSupplier): Supplier {
    return {
      id: data.id,
      name: data.name || '',
      email: data.email,
      phone: data.phone,
      website: data.website,
      address: data.address,
      city: data.city,
      country: data.country,
      contactPerson: data.contactPerson,
      notes: data.notes,
      active: data.active ?? true,
      createdAt: this.toDate(data.createdAt),
      updatedAt: this.toDate(data.updatedAt)
    };
  }

  /**
   * Prepara modelo de proveedor para enviar a fuente externa
   * Remueve campos que se manejan automáticamente (id, timestamps)
   */
  toExternal(supplier: Partial<Supplier>): Partial<ExternalSupplier> {
    return this.removeFields(supplier as any, ['id', 'createdAt', 'updatedAt']);
  }
}
