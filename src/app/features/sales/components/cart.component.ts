import { Component, computed, input, model } from '@angular/core';
import { CartLine, Sellable } from '@core/models/sale';
import { MoneyPipe } from '@shared/pipes/money.pipe';
import { cartTotal, lineTotal } from '../sale-math';

/** Suma a la línea si el producto ya está. */
export function addToCart(lines: CartLine[], item: Sellable, quantity: number): CartLine[] {
  const found = lines.find((l) => l.item.variantId === item.variantId);
  return found
    ? lines.map((l) => (l === found ? { ...l, quantity: l.quantity + quantity } : l))
    : [...lines, { item, quantity, discount: 0 }];
}

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [MoneyPipe],
  template: `
    @if (lines().length) {
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Producto</th><th class="num">Precio</th><th>Cantidad</th>
              @if (canDiscount()) {<th>Descuento ($)</th>}
              <th class="num">Total</th><th></th>
            </tr>
          </thead>
          <tbody>
            @for (l of lines(); track l.item.variantId) {
              <tr>
                <td>
                  {{ l.item.name }}<small>{{ l.item.sku }}</small>
                  @if (l.item.stock !== null && l.quantity > l.item.stock) {<small class="text-bad">Solo hay {{ l.item.stock }}</small>}
                </td>
                <td class="num">{{ l.item.price | money }}</td>
                <td>
                  <input
                    class="control" type="number" min="0" step="any"
                    [attr.aria-label]="'Cantidad de ' + l.item.name"
                    [value]="l.quantity"
                    (change)="change(l, { quantity: number($event) })"
                  />
                </td>
                @if (canDiscount()) {
                  <td>
                    <input
                      class="control" type="number" min="0" step="any"
                      [attr.aria-label]="'Descuento de ' + l.item.name"
                      [value]="l.discount"
                      (change)="change(l, { discount: number($event) })"
                    />
                  </td>
                }
                <td class="num">{{ total(l) | money }}</td>
                <td class="actions"><button type="button" class="link link--danger" (click)="remove(l)">Quitar</button></td>
              </tr>
            }
          </tbody>
          <tfoot>
            <tr><td [attr.colspan]="canDiscount() ? 4 : 3">Total productos</td><td class="num">{{ sum() | money }}</td><td></td></tr>
          </tfoot>
        </table>
      </div>
    } @else {
      <p class="empty">Agrega productos para empezar.</p>
    }
  `
})
export class CartComponent {
  lines = model.required<CartLine[]>();
  canDiscount = input<boolean>(false);
  sum = computed(() => cartTotal(this.lines()));
  total = lineTotal;

  number(event: Event): number {
    return Math.max(0, Number((event.target as HTMLInputElement).value) || 0);
  }

  /** Cantidad en cero quita la línea. El descuento no pasa del valor de la línea. */
  change(line: CartLine, patch: Partial<CartLine>) {
    const next = { ...line, ...patch };
    if (next.quantity === 0) return this.remove(line);
    next.discount = Math.min(next.discount, lineTotal({ ...next, discount: 0 }));
    this.lines.update((lines) => lines.map((l) => (l === line ? next : l)));
  }

  remove(line: CartLine) {
    this.lines.update((lines) => lines.filter((l) => l !== line));
  }
}
