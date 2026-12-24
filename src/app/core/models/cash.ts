export interface CashSessionSummary {
  id: string;
  registerName: string;
  status: 'open' | 'closed';
  openedAt: string;
  openedBy: string;
  closedAt: string | null;
  openingAmount: string;
  /** Lo que debería haber en efectivo. */
  expectedAmount: string | null;
  countedAmount: string | null;
  difference: string | null;
}

export interface CashSession extends CashSessionSummary {
  registerId: string;
  closedBy: string | null;
  closingNotes: string | null;
  cashPayments: string;
  cashIn: string;
  cashOut: string;
  expectedAmount: string;
  sales: { count: number; total: string; cancelled: number };
  byMethod: { method: string; code: string; affectsCash: boolean; checkout: string; collections: string; total: string }[];
  movements: { id: string; type: 'in' | 'out'; amount: string; reason: string; at: string; userName: string }[];
}
