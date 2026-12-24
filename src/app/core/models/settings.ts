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
}
