import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Sale, SaleReturn } from '@core/models/sale';
import { apiErrorMessage } from '@core/services/api-error';
import { ApiService, Page } from '@core/services/api.service';
import { AuthService } from '@core/services/auth.service';
import { RegisterService } from '@core/services/register.service';
import { SettingsService, returnDeadline } from '@core/services/settings.service';
import { ButtonComponent } from '@shared/components/button/button.component';
import { ReasonModalComponent } from '@shared/components/reason-modal/reason-modal.component';
import { MoneyPipe } from '@shared/pipes/money.pipe';
import { ReceiptComponent } from './receipt/receipt.component';

@Component({
  selector: 'app-sale-detail',
  standalone: true,
  imports: [DatePipe, RouterLink, ButtonComponent, ReasonModalComponent, MoneyPipe, ReceiptComponent],
  templateUrl: './sale-detail.component.html'
})
export class SaleDetailComponent {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private router = inject(Router);
  private registers = inject(RegisterService);
  private settings = inject(SettingsService);

  /** De la ruta. */
  id = input.required<string>();

  sale = signal<Sale | null>(null);
  returns = signal<SaleReturn[]>([]);
  error = signal('');
  cancelling = signal(false);
  printing = signal(false);

  canCancel = computed(() => this.auth.can('sales.cancel'));
  canReturn = computed(() => this.auth.can('returns.create'));
  /** Queda algo por devolver. */
  pending = computed(() => this.sale()?.items.some((i) => Number(i.quantity) > Number(i.returnedQuantity)));
  /** Fecha en que venció el plazo para devolver, si ya venció. */
  expired = computed(() => {
    const deadline = returnDeadline(this.sale()?.soldAt ?? '', this.settings.settings()?.returnWindowDays);
    return deadline && deadline < new Date() ? deadline : null;
  });

  constructor() {
    this.settings.load().catch(() => {});
    // Un cambio enlaza a otra venta: la misma pantalla, con otro id.
    effect(() => {
      this.id();
      untracked(() => void this.load());
    });
    this.registers.load().catch(() => {});
  }

  async load() {
    const id = this.id();
    try {
      const [sale, returns] = await Promise.all([
        this.api.get<Sale>(`/sales/${id}`),
        this.canReturn() || this.auth.can('reports.view')
          ? this.api.get<Page<SaleReturn>>('/returns', { saleId: id, pageSize: 100 }).then((r) => r.items)
          : [],
      ]);
      if (id !== this.id()) return;
      this.sale.set(sale);
      this.returns.set(returns);
      this.error.set('');
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'No se pudo cargar la venta'));
    }
  }

  cancel = (reason: string) =>
    this.api.post(`/sales/${this.id()}/cancel`, { reason, registerId: this.registers.current()?.id });

  goReturn() {
    void this.router.navigate(['/sales', this.id(), 'return']);
  }
}
