import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { CashSession } from '@core/models/cash';
import { MoneyPipe, formatMoney } from '@shared/pipes/money.pipe';
import { UI } from '@ui';

/** El cuadre de una caja, abierta o cerrada. */
@Component({
  selector: 'app-cash-summary',
  standalone: true,
  host: { class: 'stack' },
  imports: [DatePipe, MoneyPipe, UI],
  template: `
    @if (session(); as s) {
      <p class="muted">
        Abrió {{ s.openedBy }}, {{ s.openedAt | date: 'dd/MM/yyyy h:mm a' }}
        @if (s.closedAt) {· Cerró {{ s.closedBy }}, {{ s.closedAt | date: 'dd/MM/yyyy h:mm a' }}}
      </p>
      <ui-metrics>
        <ui-metric label="Debe haber en efectivo" [value]="s.expectedAmount | money" />
        @if (s.countedAmount) {
          <ui-metric label="Se contó" [value]="s.countedAmount | money" [hint]="result()" [tone]="+(s.difference ?? 0) < 0 ? 'bad' : 'neutral'" />
        }
        <ui-metric label="Base" [value]="s.openingAmount | money" />
        <ui-metric label="Efectivo recibido" [value]="s.cashPayments | money" />
        <ui-metric label="Otras entradas" [value]="s.cashIn | money" />
        <ui-metric label="Salidas" [value]="s.cashOut | money" />
        <ui-metric label="Ventas" [value]="s.sales.total | money" [hint]="s.sales.count + ' ventas' + (s.sales.cancelled ? ', ' + s.sales.cancelled + ' anuladas' : '')" />
      </ui-metrics>
      @if (s.closingNotes) {<ui-notice tone="warn">{{ s.closingNotes }}</ui-notice>}

      <ui-panel heading="Recibido por medio de pago">
        @if (s.byMethod.length) {
          <ui-table>
            <thead><tr><th>Medio</th><th class="num">Ventas</th><th class="num">Abonos</th><th class="num">Total</th></tr></thead>
            <tbody>
              @for (m of s.byMethod; track m.code) {
                <tr><td>{{ m.method }}</td><td class="num">{{ m.checkout | money }}</td><td class="num">{{ m.collections | money }}</td><td class="num">{{ m.total | money }}</td></tr>
              }
            </tbody>
          </ui-table>
        } @else {<ui-empty text="Todavía no ha entrado plata." />}
      </ui-panel>

      <ui-panel heading="Entradas y salidas de efectivo">
        @if (s.movements.length) {
          <ui-table>
            <thead><tr><th>Hora</th><th>Motivo</th><th>Quién</th><th class="num">Valor</th></tr></thead>
            <tbody>
              @for (m of s.movements; track m.id) {
                <tr>
                  <td>{{ m.at | date: 'dd/MM h:mm a' }}</td><td>{{ m.reason }}</td><td>{{ m.userName }}</td>
                  <td class="num" [class.text-bad]="m.type === 'out'" [class.text-ok]="m.type === 'in'">{{ m.type === 'out' ? '−' : '+' }} {{ m.amount | money }}</td>
                </tr>
              }
            </tbody>
          </ui-table>
        } @else {<ui-empty text="Sin movimientos." />}
      </ui-panel>
    }
  `
})
export class CashSummaryComponent {
  session = input.required<CashSession>();
  result = computed(() => {
    const difference = Number(this.session().difference ?? 0);
    if (!difference) return 'Cuadró';
    return `${difference < 0 ? 'Faltaron' : 'Sobraron'} ${formatMoney(Math.abs(difference))}`;
  });
}
