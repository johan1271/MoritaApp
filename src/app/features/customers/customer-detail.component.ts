import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CustomerPayment, OpenSale, Statement } from '@core/models/customer';
import { apiErrorMessage } from '@core/services/api-error';
import { ApiService } from '@core/services/api.service';
import { AuthService } from '@core/services/auth.service';
import { RegisterService } from '@core/services/register.service';
import { ButtonComponent } from '@shared/components/button/button.component';
import { ReasonModalComponent } from '@shared/components/reason-modal/reason-modal.component';
import { MoneyPipe, formatMoney } from '@shared/pipes/money.pipe';
import { CollectFormComponent } from './collect-form.component';
import { CustomerFormComponent } from './customer-form.component';

@Component({
  selector: 'app-customer-detail',
  standalone: true,
  imports: [DatePipe, RouterLink, ButtonComponent, ReasonModalComponent, MoneyPipe, CollectFormComponent, CustomerFormComponent],
  templateUrl: './customer-detail.component.html'
})
export class CustomerDetailComponent implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private registers = inject(RegisterService);
  readonly format = formatMoney;

  /** De la ruta. */
  id = input.required<string>();

  canManage = computed(() => this.auth.can('customers.manage'));
  canCollect = computed(() => this.auth.can('payments.create'));
  canVoid = computed(() => this.auth.can('payments.void'));

  statement = signal<Statement | null>(null);
  error = signal('');
  message = signal('');
  editing = signal(false);
  collecting = signal<{ sale?: OpenSale } | null>(null);
  voiding = signal<CustomerPayment | null>(null);

  ngOnInit() {
    void this.load();
    if (this.auth.can('cash.operate')) this.registers.load().catch(() => {});
  }

  async load() {
    try {
      this.statement.set(await this.api.get<Statement>(`/customers/${this.id()}/statement`));
      this.error.set('');
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'No se pudo cargar el cliente'));
    }
  }

  onCollected(message: string) {
    this.collecting.set(null);
    this.message.set(message);
    void this.load();
  }

  voidPayment = (reason: string) =>
    this.api.post(`/payments/${this.voiding()!.id}/void`, { reason, registerId: this.registers.current()?.id });

  onVoided() {
    this.voiding.set(null);
    this.message.set('Abono anulado.');
    void this.load();
  }
}
