import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Customer, PaymentMethod, Statement } from '@core/models/customer';
import { CartLine, PaymentLine, Sale, Sellable } from '@core/models/sale';
import { apiErrorMessage } from '@core/services/api-error';
import { ApiService } from '@core/services/api.service';
import { AuthService } from '@core/services/auth.service';
import { localDate } from '@core/services/form-values';
import { RegisterService } from '@core/services/register.service';
import { SellablesService } from '@core/services/sellables.service';
import { ButtonComponent } from '@shared/components/button/button.component';
import { FieldComponent } from '@shared/components/field/field.component';
import { ModalComponent } from '@shared/components/modal/modal.component';
import { RegisterNoticeComponent } from '@shared/components/register-notice/register-notice.component';
import { MoneyPipe } from '@shared/pipes/money.pipe';
import { CartComponent, addToCart } from './components/cart.component';
import { CustomerPickerComponent } from './components/customer-picker.component';
import { PaymentLinesComponent } from './components/payment-lines.component';
import { ProductPickerComponent } from '@shared/components/product-picker/product-picker.component';
import { ReceiptComponent } from './receipt/receipt.component';
import { Frequency, addPeriod, cartTotal, resolvePayments, splitEvenly, sum, surchargeAmount } from './sale-math';

@Component({
  selector: 'app-new-sale',
  standalone: true,
  imports: [DatePipe, MoneyPipe, ButtonComponent, FieldComponent, ModalComponent, RegisterNoticeComponent, CartComponent, CustomerPickerComponent, PaymentLinesComponent, ProductPickerComponent, ReceiptComponent],
  templateUrl: './new-sale.component.html',
  styleUrl: './new-sale.component.scss'
})
export class NewSaleComponent {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private router = inject(Router);
  private registers = inject(RegisterService);
  private sellables = inject(SellablesService);

  readonly today = localDate();
  readonly abs = Math.abs;
  readonly frequencies: { value: Frequency; label: string }[] = [
    { value: 'weekly', label: 'Semana' },
    { value: 'biweekly', label: '15 días' },
    { value: 'monthly', label: 'Mes' },
  ];

  canDiscount = computed(() => this.auth.can('sales.discount'));
  allMethods = signal<PaymentMethod[]>([]);

  lines = signal<CartLine[]>([]);
  customer = signal<Customer | null>(null);
  account = signal<Statement | null>(null);
  payments = signal<PaymentLine[]>([]);
  credit = signal(false);
  count = signal(1);
  frequency = signal<Frequency>('monthly');
  firstDue = signal(addPeriod(localDate(), 'monthly', 1));
  /** Valores escritos a mano; null si las cuotas van iguales. */
  amounts = signal<number[] | null>(null);
  surchargeType = signal<'percent' | 'amount'>('percent');
  surchargeValue = signal(0);
  notes = signal('');

  saving = signal(false);
  error = signal('');
  printing = signal(false);
  done = signal<(Sale & { change: string }) | null>(null);

  /** El saldo a favor solo sirve si el cliente tiene. */
  methods = computed(() => this.allMethods().filter((m) => m.kind !== 'store_credit' || Number(this.account()?.storeCredit)));
  itemsTotal = computed(() => cartTotal(this.lines()));
  surcharge = computed(() =>
    this.credit() ? surchargeAmount(this.itemsTotal(), this.surchargeType(), this.surchargeValue()) : 0,
  );
  total = computed(() => sum([this.itemsTotal(), this.surcharge()]));
  resolved = computed(() => resolvePayments(this.payments(), this.total(), !this.credit()));
  paid = computed(() => sum(this.resolved().map((p) => p.amount)));
  change = computed(() => sum([this.paid(), -this.total()]));
  balance = computed(() => Math.max(0, sum([this.total(), -this.paid()])));
  schedule = computed(() => {
    const values = this.amounts() ?? splitEvenly(this.balance(), this.count());
    return values.map((amount, i) => ({
      number: i + 1,
      amount,
      dueDate: addPeriod(this.firstDue(), this.frequency(), i),
    }));
  });
  /** Positivo: a las cuotas les falta; negativo: les sobra. */
  amountsDiff = computed(() => (this.credit() && this.amounts() ? sum([this.balance(), ...this.amounts()!.map((a) => -a)]) : 0));

  /** Por qué no se puede guardar todavía. */
  blocker = computed(() => {
    if (!this.lines().length) return 'Agrega productos';
    if (this.registers.current() && !this.registers.isOpen()) return 'La caja está cerrada';
    if (this.credit()) {
      if (!this.customer()) return 'Para fiar, elige el cliente';
      if (this.paid() > this.total()) return 'El abono supera el total';
      if (this.balance() <= 0) return 'Queda pagada completa: pásala a contado';
      if (this.amountsDiff()) return 'Las cuotas no suman el saldo';
      if (this.schedule().some((i) => i.amount <= 0)) return 'Cada cuota debe ser mayor que cero';
    } else if (this.change() < 0) return 'Falta plata para completar el pago';
    return '';
  });

  constructor() {
    void this.load();
  }

  private async load() {
    try {
      const [methods] = await Promise.all([
        this.api.get<PaymentMethod[]>('/payment-methods'),
        this.sellables.load(),
      ]);
      this.allMethods.set(methods);
      if (!this.payments().length) this.payments.set(this.defaultPayment());
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'No se pudieron cargar los productos'));
    }
  }

  value(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }

  positive(event: Event): number {
    return Math.max(0, Number(this.value(event)) || 0);
  }

  add({ item, quantity }: { item: Sellable; quantity: number }) {
    this.lines.update((lines) => addToCart(lines, item, quantity));
  }

  async setCustomer(customer: Customer | null) {
    this.customer.set(customer);
    this.account.set(null);
    // Lo que se iba a pagar con el saldo del cliente anterior ya no aplica.
    const storeCredit = this.allMethods().find((m) => m.kind === 'store_credit')?.id;
    this.payments.update((lines) => lines.filter((l) => l.methodId !== storeCredit));
    if (!this.payments().length) this.payments.set(this.defaultPayment());
    if (!customer) return;
    try {
      const account = await this.api.get<Statement>(`/customers/${customer.id}/statement`);
      if (this.customer()?.id === customer.id) this.account.set(account);
    } catch {
      // Es solo informativo: si el cupo no alcanza, la API lo dice al guardar.
    }
  }

  setCount(count: number) {
    this.count.set(count);
    this.amounts.set(null);
  }

  setFrequency(frequency: Frequency) {
    this.frequency.set(frequency);
    this.firstDue.set(addPeriod(this.today, frequency, 1));
  }

  toggleAmounts() {
    this.amounts.update((a) => (a ? null : splitEvenly(this.balance(), this.count())));
  }

  setAmount(index: number, amount: number) {
    this.amounts.update((a) => a!.map((v, i) => (i === index ? amount : v)));
  }

  async save() {
    if (this.blocker() || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    const credit = this.credit();
    try {
      this.done.set(
        await this.api.post<Sale & { change: string }>('/sales', {
          items: this.lines().map((l) => ({
            variantId: l.item.variantId,
            quantity: l.quantity,
            discount: l.discount,
          })),
          payments: this.resolved(),
          paymentTerms: credit ? 'credit' : 'cash',
          customerId: this.customer()?.id,
          registerId: this.registers.current()?.id,
          notes: this.notes().trim() || undefined,
          ...(credit && {
            installments: {
              count: this.count(),
              frequency: this.frequency(),
              firstDueDate: this.firstDue(),
              amounts: this.amounts() ?? undefined,
            },
            surcharge: this.surchargeValue()
              ? { type: this.surchargeType(), value: this.surchargeValue() }
              : undefined,
          }),
        }),
      );
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'No se pudo registrar la venta. Revisa en Ventas si quedó antes de repetirla.'));
    } finally {
      this.saving.set(false);
    }
  }

  open(id: string) {
    void this.router.navigate(['/sales', id]);
  }

  reset() {
    this.done.set(null);
    this.printing.set(false);
    this.lines.set([]);
    this.customer.set(null);
    this.account.set(null);
    this.payments.set(this.defaultPayment());
    this.credit.set(false);
    this.setCount(1);
    this.setFrequency('monthly');
    this.surchargeValue.set(0);
    this.notes.set('');
    void this.load();
  }

  private defaultPayment(): PaymentLine[] {
    const cash = this.allMethods().find((m) => m.affectsCash) ?? this.allMethods()[0];
    return cash ? [{ methodId: cash.id, amount: null, reference: '' }] : [];
  }
}
