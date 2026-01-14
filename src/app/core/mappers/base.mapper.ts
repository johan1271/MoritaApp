/**
 * Base Mapper
 * Clase abstracta genérica para mapear datos entre fuentes externas y modelos internos
 * @template TModel - Tipo del modelo interno de la aplicación
 * @template TExternal - Tipo de datos externos (por defecto: any)
 */
export abstract class BaseMapper<TModel, TExternal = any> {
  /**
   * Convierte datos externos a modelo interno
   * @param data - Datos de la fuente externa
   * @returns Modelo interno de la aplicación
   */
  abstract fromExternal(data: TExternal): TModel;

  /**
   * Convierte lista de datos externos a lista de modelos internos
   * @param dataList - Lista de datos externos
   * @returns Lista de modelos internos
   */
  fromExternalList(dataList: TExternal[]): TModel[] {
    return dataList.map(data => this.fromExternal(data));
  }

  /**
   * Prepara modelo interno para enviar a fuente externa
   * Remueve campos que no deben ser enviados (id, timestamps automáticos, etc.)
   * @param model - Modelo interno (puede ser parcial)
   * @returns Datos preparados para la fuente externa
   */
  abstract toExternal(model: Partial<TModel>): Partial<TExternal>;

  /**
   * Convierte diferentes formatos de fecha a Date
   * Soporta: Timestamps con método toDate(), ISO string, timestamp numérico, Date
   * @param dateValue - Valor de fecha en cualquier formato
   * @returns Objeto Date
   */
  protected toDate(dateValue: any): Date {
    // Si no existe, retorna fecha actual
    if (!dateValue) {
      return new Date();
    }

    // Si tiene método toDate (Timestamp de bases de datos como Firestore)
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

    // Fallback a fecha actual
    return new Date();
  }

  /**
   * Remueve campos especificados de un objeto
   * Útil para preparar datos antes de enviarlos a fuentes externas
   * @param obj - Objeto a procesar
   * @param fieldsToRemove - Lista de nombres de campos a remover
   * @returns Nuevo objeto sin los campos especificados
   */
  protected removeFields<T extends Record<string, any>>(
    obj: T,
    fieldsToRemove: string[]
  ): Partial<T> {
    const result = { ...obj };
    fieldsToRemove.forEach(field => {
      delete result[field];
    });
    return result;
  }

  /**
   * Valida que los campos requeridos estén presentes
   * @param data - Datos a validar
   * @param requiredFields - Lista de campos requeridos
   * @throws Error si falta algún campo requerido
   */
  protected validateRequiredFields(data: any, requiredFields: string[]): void {
    const missingFields = requiredFields.filter(field => !(field in data));
    if (missingFields.length > 0) {
      throw new Error(`Campos requeridos faltantes: ${missingFields.join(', ')}`);
    }
  }
}
