interface Result {
  amount: string;
  net: string;
  cost: string;
  profit: string;
}
export interface SalesReport {
  totals: Result & {
    sales: number;
    cancelled: number;
    gross: string;
    discounts: string;
    tax: string;
    surcharge: string;
    credit: string;
    returns: number;
    returned: string;
  };
  series: { date: string; amount: string; profit: string }[];
  sellers: (Result & { name: string })[];
  categories: (Result & { name: string })[];
  methods: { name: string; code: string; amount: string; count: number }[];
}

export interface ProductReport extends Result {
  variantId: string;
  sku: string;
  name: string;
  quantity: string;
}

export interface ReceivablesReport {
  totals: { balance: string; overdue: string };
  customers: {
    customerId: string;
    name: string;
    phone: string | null;
    balance: string;
    current: string;
    days30: string;
    days60: string;
    older: string;
    daysOverdue: number;
  }[];
}

export interface InventoryReport {
  totals: { units: string; cost: string; retail: string; outOfStock: number; lowStock: number };
  categories: { name: string; units: string; cost: string; retail: string }[];
}
