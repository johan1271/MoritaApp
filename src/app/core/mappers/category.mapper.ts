import { Category } from '../models';

/**
 * Category Mapper
 * Transforma datos entre Firebase y el modelo de dominio de la aplicación
 */
export class CategoryMapper {
  /**
   * Convierte datos de Firebase (con Timestamp) a modelo de dominio (con Date)
   * Maneja diferentes formatos de fecha que puedan venir del backend
   */
  static fromFirestore(data: any): Category {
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
   * Convierte lista de datos de Firebase a modelos de dominio
   */
  static fromFirestoreList(dataList: any[]): Category[] {
    return dataList.map(data => this.fromFirestore(data));
  }

  /**
   * Prepara datos del modelo de dominio para enviar a Firebase
   * Remueve campos que Firebase maneja automáticamente
   */
  static toFirestore(category: Partial<Category>): any {
    const { id, createdAt, updatedAt, ...data } = category as any;
    return data;
  }

  /**
   * Convierte diferentes formatos de fecha a Date
   * Soporta: Timestamp de Firestore, ISO string, number, Date
   */
  private static toDate(dateValue: any): Date {
    // Si no existe, retorna fecha actual
    if (!dateValue) {
      return new Date();
    }

    // Si es un Timestamp de Firestore (tiene método toDate)
    if (dateValue?.toDate && typeof dateValue.toDate === 'function') {
      return dateValue.toDate();
    }

    // Si es un string ISO o timestamp numérico
    if (typeof dateValue === 'string' || typeof dateValue === 'number') {
      return new Date(dateValue);
    }

    // Si ya es un Date
    if (dateValue instanceof Date) {
      return dateValue;
    }

    // Fallback
    return new Date();
  }
}
