import { Category } from '../models';
import { BaseMapper } from './base.mapper';

/**
 * External Category Model
 * Representa la estructura de datos tal como viene de la fuente externa
 */
export interface ExternalCategory {
  id?: string;
  name: string;
  description?: string;
  imageUrl?: string;
  active: boolean;
  createdAt: any; // Timestamp object with toDate() method
  updatedAt: any; // Timestamp object with toDate() method
}

/**
 * Category Mapper
 * Transforma datos entre fuentes externas y el modelo de dominio de categorías
 */
export class CategoryMapper extends BaseMapper<Category, ExternalCategory> {
  /**
   * Convierte datos externos a modelo de categoría
   * Maneja diferentes formatos de fecha que puedan venir de la fuente externa
   */
  fromExternal(data: ExternalCategory): Category {
    return {
      id: data.id,
      name: data.name || '',
      description: data.description || '',
      imageUrl: data.imageUrl || '',
      active: data.active ?? true,
      createdAt: this.toDate(data.createdAt),
      updatedAt: this.toDate(data.updatedAt)
    };
  }

  /**
   * Prepara modelo de categoría para enviar a fuente externa
   * Remueve campos que se manejan automáticamente (id, timestamps)
   */
  toExternal(category: Partial<Category>): Partial<ExternalCategory> {
    return this.removeFields(category as any, ['id', 'createdAt', 'updatedAt']);
  }
}
