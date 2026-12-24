import { Component, input, model } from '@angular/core';
import { PaymentMethod } from '@core/models/customer';
import { PaymentLine } from '@core/models/sale';

/** Uno o varios medios de pago. */
@Component({
  selector: 'app-payment-lines',
  standalone: true,
  styles: `
    .line { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding-bottom: 12px; margin-bottom: 12px; border-bottom: 1px solid var(--border-light); }
    .line .reference { grid-column: 1 / -1; display: flex; gap: 8px; }
  `,
  template: `
    @for (line of lines(); track $index; let i = $index) {
      <div class="line">
        <select class="control" [attr.aria-label]="'Medio de pago ' + (i + 1)" (change)="change(i, { methodId: value($event) })">
          @for (m of methods(); track m.id) {<option [value]="m.id" [selected]="m.id === line.methodId">{{ m.name }}</option>}
        </select>
        <input
          class="control" type="number" min="0" step="any"
          [attr.aria-label]="'Valor del pago ' + (i + 1)"
          [placeholder]="placeholder()"
          [value]="line.amount ?? ''"
          (input)="change(i, { amount: value($event) === '' ? null : +value($event) })"
        />
        @if (!affectsCash(line.methodId) || lines().length > 1) {
          <div class="reference">
            <input
              class="control" maxlength="80" placeholder="Comprobante (opcional)"
              [attr.aria-label]="'Comprobante del pago ' + (i + 1)"
              [value]="line.reference"
              (input)="change(i, { reference: value($event) })"
            />
            @if (lines().length > 1) {<button type="button" class="link link--danger" (click)="remove(i)">Quitar</button>}
          </div>
        }
      </div>
    }
    <button type="button" class="link" (click)="add()">+ Otro medio de pago</button>
  `
})
export class PaymentLinesComponent {
  methods = input.required<PaymentMethod[]>();
  lines = model.required<PaymentLine[]>();
  placeholder = input<string>('Valor exacto');

  value(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }

  affectsCash(id: string): boolean {
    return this.methods().find((m) => m.id === id)?.affectsCash ?? true;
  }

  add() {
    const used = this.lines().map((l) => l.methodId);
    const next = this.methods().find((m) => !used.includes(m.id)) ?? this.methods()[0];
    if (next) this.lines.update((l) => [...l, { methodId: next.id, amount: null, reference: '' }]);
  }

  change(index: number, patch: Partial<PaymentLine>) {
    this.lines.update((lines) => lines.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  }

  remove(index: number) {
    this.lines.update((lines) => lines.filter((_, i) => i !== index));
  }
}
