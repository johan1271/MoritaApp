export type ReceiptFormat = 'ticket' | 'letter';

/** Datos y reglas de la tienda. */
export interface Settings {
  businessName: string;
  taxId: string | null;
  phone: string | null;
  address: string | null;
  receiptFooter: string | null;
  receiptFormat: ReceiptFormat;
  /** Días para devolver o cambiar; null, sin límite. */
  returnWindowDays: number | null;
  /** Ganancia sobre el costo para sugerir precios; null, no se sugieren. Llega como texto. */
  markupPercent: string | number | null;
  /** El precio sugerido sube al siguiente múltiplo. */
  priceRounding: number;
}
