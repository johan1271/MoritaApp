import { Installment } from './customer';

/** Lo que se puede vender: una variante activa con lo que hay de ella. */
export interface Sellable {
  variantId: string;
  type: 'simple' | 'variant' | 'service' | 'bundle';
  sku: string;
  name: string;
  price: number;
  /** null si no lleva inventario (servicios). En un kit, los que alcanzan con sus piezas. */
  stock: number | null;
  imageUrl: string | null;
}

export interface CartLine {
  item: Sellable;
  quantity: number;
  /** En pesos, sobre toda la línea. */
  discount: number;
}

export interface PaymentLine {
  methodId: string;
  /** Vacío: lo que falte por pagar. */
  amount: number | null;
  reference: string;
}

export interface SaleSummary {
  id: string;
  number: string;
  status: 'completed' | 'cancelled';
  paymentTerms: 'cash' | 'credit';
  customerId: string | null;
  customerName: string | null;
  sellerName: string;
  soldAt: string;
  subtotal: string;
  discountTotal: string;
  taxTotal: string;
  surcharge: string;
  total: string;
  paidTotal: string;
  balance: string;
  returnedTotal: string;
  notes: string | null;
}

export interface SaleItem {
  id: string;
  variantId: string;
  sku: string;
  name: string;
  quantity: string;
  returnedQuantity: string;
  unitPrice: string;
  discount: string;
  lineTotal: string;
}

export interface Sale extends SaleSummary {
  items: SaleItem[];
  payments: {
    id: string;
    method: string;
    methodCode: string;
    source: string;
    amount: string;
    reference: string | null;
    status: string;
    receivedAt: string;
  }[];
  installments: Installment[];
}

export interface SaleReturn {
  id: string;
  number: string;
  saleId: string;
  reason: string;
  refundType: 'cash' | 'store_credit' | 'exchange';
  total: string;
  debtApplied: string;
  cashRefunded: string;
  creditIssued: string;
  exchangeSaleId: string | null;
  exchangeSaleNumber: string | null;
  processedBy: string;
  processedAt: string;
}
