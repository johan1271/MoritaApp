import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { CashSession } from '@core/models/cash';
import { MoneyPipe } from '@shared/pipes/money.pipe';

/** El cuadre de una caja, abierta o cerrada. */
@Component({
  selector: 'app-cash-summary',
  standalone: true,
  imports: [DatePipe, MoneyPipe],
  template: `
    @if (session(); as s) {
      <p class="muted">
        Abrió {{ s.openedBy }}, {{ s.openedAt | date: 'dd/MM/yyyy h:mm a' }}
        @if (s.closedAt) {· Cerró {{ s.closedBy }}, {{ s.closedAt | date: 'dd/MM/yyyy h:mm a' }}}
      </p>
      <br />
      <div class="metrics">
        <div><span>Debe haber en efectivo</span><strong>{{ s.expectedAmount | money }}</strong></div>
        @if (s.countedAmount) {
          <div>
            <span>Se contó</span><strong>{{ s.countedAmount | money }}</strong>
            <small [class.text-bad]="+(s.difference ?? 0) < 0">
              {{ +(s.difference ?? 0) === 0 ? 'Cuadró' : +(s.difference ?? 0) < 0 ? 'Faltaron ' + abs(s.difference) : 'Sobraron ' + abs(s.difference) }}
            </small>
          </div>
        }
        <div><span>Base</span><strong>{{ s.openingAmount | money }}</strong></div>
        <div><span>Efectivo recibido</span><strong>{{ s.cashPayments | money }}</strong></div>
        <div><span>Otras entradas</span><strong>{{ s.cashIn | money }}</strong></div>
        <div><span>Salidas</span><strong>{{ s.cashOut | money }}</strong></div>
        <div>
          <span>Ventas</span><strong>{{ s.sales.total | money }}</strong>
          <small>{{ s.sales.count }} ventas@if (s.sales.cancelled) {, {{ s.sales.cancelled }} anuladas}</small>
        </div>
      </div>
      @if (s.closingNotes) {<p class="notice notice--warn">{{ s.closingNotes }}</p>}

      <section class="panel">
        <h2>Recibido por medio de pago</h2>
        @if (s.byMethod.length) {
          <div class="table-scroll">
            <table class="data-table">
              <thead><tr><th>Medio</th><th class="num">Ventas</th><th class="num">Abonos</th><th class="num">Total</th></tr></thead>
              <tbody>
                @for (m of s.byMethod; track m.code) {
                  <tr><td>{{ m.method }}</td><td class="num">{{ m.checkout | money }}</td><td class="num">{{ m.collections | money }}</td><td class="num">{{ m.total | money }}</td></tr>
                }
              </tbody>
            </table>
          </div>
        } @else {<p class="empty">Todavía no ha entrado plata.</p>}
      </section>

      <section class="panel">
        <h2>Entradas y salidas de efectivo</h2>
        @if (s.movements.length) {
          <div class="table-scroll">
            <table class="data-table">
              <thead><tr><th>Hora</th><th>Motivo</th><th>Quién</th><th class="num">Valor</th></tr></thead>
              <tbody>
                @for (m of s.movements; track m.id) {
                  <tr>
                    <td>{{ m.at | date: 'dd/MM h:mm a' }}</td><td>{{ m.reason }}</td><td>{{ m.userName }}</td>
                    <td class="num" [class.text-bad]="m.type === 'out'" [class.text-ok]="m.type === 'in'">{{ m.type === 'out' ? '−' : '+' }} {{ m.amount | money }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        } @else {<p class="empty">Sin movimientos.</p>}
      </section>
    }
  `
})
export class CashSummaryComponent {
  session = input.required<CashSession>();
  private money = new MoneyPipe();
  abs = (value: string | null) => this.money.transform(Math.abs(Number(value ?? 0)));
}
