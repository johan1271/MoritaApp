import { Component, computed, input, model } from '@angular/core';
import { Plus } from 'lucide-angular';
import { PaymentMethod } from '@core/models/customer';
import { PaymentLine } from '@core/models/sale';
import { UI } from '@ui';

/** Uno o varios medios de pago. */
@Component({
  selector: 'app-payment-lines',
  standalone: true,
  imports: [UI],
  styles: `
    :host { display: flex; flex-direction: column; align-items: flex-start; gap: var(--space-3); }
    .line { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-2); width: 100%; }
    .line + .line { padding-top: var(--space-3); border-top: 1px solid var(--border); }
    .reference { grid-column: 1 / -1; display: flex; align-items: center; gap: var(--space-3); }
    .reference ui-input { flex: 1; }
  `,
  template: `
    @for (line of lines(); track $index; let i = $index) {
      <div class="line">
        <ui-select [ariaLabel]="'Medio de pago ' + (i + 1)" [options]="options()" [value]="line.methodId" (valueChange)="change(i, { methodId: $event })" />
        <ui-number [ariaLabel]="'Valor del pago ' + (i + 1)" [placeholder]="placeholder()" [value]="line.amount" (valueChange)="change(i, { amount: $event })" />
        @if (!affectsCash(line.methodId) || lines().length > 1) {
          <div class="reference">
            <ui-input
              maxlength="80" placeholder="Comprobante (opcional)" [ariaLabel]="'Comprobante del pago ' + (i + 1)"
              [value]="line.reference" (valueChange)="change(i, { reference: $event })"
            />
            @if (lines().length > 1) {<ui-button variant="link-danger" label="Quitar" (clicked)="remove(i)" />}
          </div>
        }
      </div>
    }
    <ui-button variant="link" label="Otro medio de pago" [icon]="Plus" (clicked)="add()" />
  `
})
export class PaymentLinesComponent {
  readonly Plus = Plus;
  methods = input.required<PaymentMethod[]>();
  lines = model.required<PaymentLine[]>();
  placeholder = input<string>('Valor exacto');

  options = computed(() => this.methods().map((m) => ({ value: m.id, label: m.name })));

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
