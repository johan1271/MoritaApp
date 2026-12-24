import { Pipe, PipeTransform } from '@angular/core';

const whole = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 2 });

/** Pesos colombianos: $ 23.800. Los centavos solo aparecen si los hay. */
export function formatMoney(value: string | number | null | undefined): string {
  const amount = Number(value ?? 0);
  return (Number.isInteger(amount) ? whole : cents).format(amount);
}

@Pipe({ name: 'money', standalone: true })
export class MoneyPipe implements PipeTransform {
  transform = formatMoney;
}
