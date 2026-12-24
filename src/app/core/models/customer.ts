export interface Customer {
  id: string;
  docType: string;
  docNumber: string;
  name: string;
  email: string | null;
  phone: string | null;
  birthday: string | null;
  creditLimit: string;
  creditDays: number;
  creditStatus: 'active' | 'blocked';
  /** Lo que debe. */
  balance: string;
  /** Lo que aún se le puede fiar. */
  available: string;
  dataConsentAt: string | null;
  notes: string | null;
}

export interface Installment {
  number: number;
  dueDate: string;
  amount: string;
  paidAmount: string;
  status: string;
  daysOverdue: number;
}

export interface CustomerPayment {
  id: string;
  method: string;
  amount: string;
  source: 'checkout' | 'collection';
  status: 'applied' | 'voided';
  voidReason: string | null;
  reference: string | null;
  receivedAt: string;
}

export interface OpenSale {
  id: string;
  number: string;
  soldAt: string;
  total: string;
  surcharge: string;
  paidTotal: string;
  balance: string;
  installments: Installment[];
}

/** Estado de cuenta: lo que debe, venta por venta, y sus últimos pagos. */
export interface Statement {
  customer: Customer;
  storeCredit: string;
  overdue: string;
  nextDue: Installment | null;
  sales: OpenSale[];
  payments: CustomerPayment[];
}

export interface DueInstallment {
  saleId: string;
  saleNumber: string;
  customerId: string;
  customerName: string;
  phone: string | null;
  number: number;
  dueDate: string;
  amount: string;
  remaining: string;
  daysOverdue: number;
}

export interface PaymentMethod {
  id: string;
  code: string;
  name: string;
  kind: string;
  affectsCash: boolean;
}
