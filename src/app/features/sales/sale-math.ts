import { CartLine, PaymentLine } from '@core/models/sale';

/**
 * Cuentas para mostrar mientras se arma la venta. El valor que queda es el que calcula la API.
 * Todo pasa por centavos enteros para no arrastrar errores de decimales.
 */
const cents = (amount: number) => Math.round(amount * 100);
const pesos = (amount: number) => amount / 100;

export const lineTotal = (l: CartLine) =>
  pesos(Math.round(cents(l.item.price) * l.quantity) - cents(l.discount));

export const cartTotal = (lines: CartLine[]) =>
  pesos(lines.reduce((sum, l) => sum + cents(lineTotal(l)), 0));

export type Frequency = 'weekly' | 'biweekly' | 'monthly';

export const surchargeAmount = (total: number, type: 'percent' | 'amount', value: number) =>
  type === 'percent' ? pesos(Math.round((cents(total) * value) / 100)) : value;

/** Cuotas iguales; la última lleva los centavos que sobran. */
export function splitEvenly(total: number, count: number): number[] {
  const base = Math.floor(cents(total) / count);
  return Array.from({ length: count }, (_, i) =>
    pesos(i === count - 1 ? cents(total) - base * (count - 1) : base),
  );
}

export const sum = (amounts: number[]) => pesos(amounts.reduce((s, a) => s + cents(a), 0));

/** Suma periodos a una fecha AAAA-MM-DD. El 31 pasa al último día de los meses cortos. */
export function addPeriod(date: string, frequency: Frequency, times: number): string {
  const [y, m, d] = date.split('-').map(Number);
  if (frequency !== 'monthly') {
    const days = (frequency === 'weekly' ? 7 : 15) * times;
    return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
  }
  const lastDay = new Date(Date.UTC(y, m + times, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + times, Math.min(d, lastDay))).toISOString().slice(0, 10);
}

export interface Payment {
  methodId: string;
  amount: number;
  reference?: string;
}

/** Lo que se envía a la API. Con `fillMissing`, una línea sin valor paga lo que falte. */
export function resolvePayments(lines: PaymentLine[], total: number, fillMissing: boolean): Payment[] {
  let missing = cents(total) - lines.reduce((s, l) => s + cents(l.amount ?? 0), 0);
  const payments: Payment[] = [];
  for (const line of lines) {
    let amount = cents(line.amount ?? 0);
    if (line.amount === null && fillMissing && missing > 0) {
      amount = missing;
      missing = 0;
    }
    if (amount > 0)
      payments.push({
        methodId: line.methodId,
        amount: pesos(amount),
        reference: line.reference.trim() || undefined,
      });
  }
  return payments;
}
