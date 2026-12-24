import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Customer, PaymentMethod } from '@core/models/customer';
import { CartLine, PaymentLine, Sale, SaleItem, Sellable } from '@core/models/sale';
import { apiErrorMessage } from '@core/services/api-error';
import { ApiService } from '@core/services/api.service';
import { AuthService } from '@core/services/auth.service';
import { RegisterService } from '@core/services/register.service';
import { SellablesService } from '@core/services/sellables.service';
import { ButtonComponent } from '@shared/components/button/button.component';
import { FieldComponent } from '@shared/components/field/field.component';
import { RegisterNoticeComponent } from '@shared/components/register-notice/register-notice.component';
import { MoneyPipe, formatMoney } from '@shared/pipes/money.pipe';
import { CartComponent, addToCart } from './components/cart.component';
import { CustomerPickerComponent } from './components/customer-picker.component';
import { PaymentLinesComponent } from './components/payment-lines.component';
import { ProductPickerComponent } from '@shared/components/product-picker/product-picker.component';
import { cartTotal, resolvePayments, sum } from './sale-math';

interface ReturnLine extends SaleItem {
  max: number;
  /** Lo que se devuelve ahora. */
  returning: number;
  damaged: boolean;
}

@Component({
  selector: 'app-return-sale',
  standalone: true,
  imports: [RouterLink, MoneyPipe, ButtonComponent, FieldComponent, RegisterNoticeComponent, CartComponent, CustomerPickerComponent, PaymentLinesComponent, ProductPickerComponent],
  templateUrl: './return-sale.component.html'
})
export class ReturnSaleComponent implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private router = inject(Router);
  private registers = inject(RegisterService);
  private sellables = inject(SellablesService);
  readonly format = formatMoney;
  readonly options = [
    { value: 'exchange', label: 'Otro producto (cambio)' },
    { value: 'cash', label: 'Efectivo' },
    { value: 'store_credit', label: 'Saldo a favor' },
  ] as const;

  /** De la ruta. */
  id = input.required<string>();

  canDiscount = computed(() => this.auth.can('sales.discount'));
  sale = signal<Sale | null>(null);
  lines = signal<ReturnLine[]>([]);
  reason = signal('');
  type = signal<'exchange' | 'cash' | 'store_credit'>('exchange');
  cart = signal<CartLine[]>([]);
  methods = signal<PaymentMethod[]>([]);
  payments = signal<PaymentLine[]>([]);
  remainder = signal<'cash' | 'store_credit'>('cash');
  customer = signal<Customer | null>(null);
  saving = signal(false);
  error = signal('');

  /** Lo que pagó por esas unidades más la parte del recargo. La API hace la cuenta definitiva. */
  value = computed(() => {
    const s = this.sale();
    if (!s) return 0;
    const items = sum(this.lines().map((l) => this.lineValue(l)));
    const base = Number(s.total) - Number(s.surcharge);
    return base > 0 ? sum([items, (Number(s.surcharge) * items) / base]) : items;
  });
  newTotal = computed(() => (this.type() === 'exchange' ? cartTotal(this.cart()) : 0));
  toPay = computed(() => Math.max(0, sum([this.newTotal(), -this.value()])));
  /** Lo que queda para entregar después del cambio y de la deuda. */
  left = computed(() => Math.max(0, sum([this.value(), -this.newTotal(), -Number(this.sale()?.balance ?? 0)])));
  needsCustomer = computed(() => {
    const how = this.type() === 'exchange' ? this.remainder() : this.type();
    return !this.sale()?.customerId && how === 'store_credit' && this.left() > 0;
  });

  blocker = computed(() => {
    if (!this.lines().some((l) => l.returning > 0)) return 'Indica qué devuelve';
    if (this.reason().trim().length < 3) return 'Escribe el motivo';
    if (this.registers.current() && !this.registers.isOpen()) return 'La caja está cerrada';
    if (this.type() === 'exchange' && !this.cart().length) return 'Elige qué se lleva';
    if (this.needsCustomer() && !this.customer()) return 'Elige el cliente';
    return '';
  });

  async ngOnInit() {
    try {
      const [sale, methods] = await Promise.all([
        this.api.get<Sale>(`/sales/${this.id()}`),
        this.api.get<PaymentMethod[]>('/payment-methods'),
        this.sellables.load(),
      ]);
      this.methods.set(methods.filter((m) => m.kind !== 'store_credit' || sale.customerId));
      const cash = methods.find((m) => m.affectsCash) ?? methods[0];
      if (cash) this.payments.set([{ methodId: cash.id, amount: null, reference: '' }]);
      const lines = sale.items
        .map((i) => ({ ...i, max: Number(i.quantity) - Number(i.returnedQuantity), returning: 0, damaged: false }))
        .filter((l) => l.max > 0);
      // Con un solo producto casi siempre es ese el que devuelven.
      if (lines.length === 1 && lines[0].max === 1) lines[0].returning = 1;
      this.lines.set(lines);
      this.sale.set(sale);
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'No se pudo cargar la venta'));
    }
  }

  text(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }

  lineValue(l: ReturnLine): number {
    return Math.round((Number(l.lineTotal) * 100 * l.returning) / Number(l.quantity)) / 100;
  }

  setReturning(line: ReturnLine, event: Event) {
    const target = event.target as HTMLInputElement;
    const returning = Math.min(line.max, Math.max(0, Number(target.value) || 0));
    target.value = String(returning);
    this.patch(line, { returning });
  }

  patch(line: ReturnLine, patch: Partial<ReturnLine>) {
    this.lines.update((lines) => lines.map((l) => (l === line ? { ...l, ...patch } : l)));
  }

  add({ item, quantity }: { item: Sellable; quantity: number }) {
    this.cart.update((lines) => addToCart(lines, item, quantity));
  }

  async save() {
    if (this.blocker() || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    const type = this.type();
    try {
      await this.api.post(`/sales/${this.id()}/returns`, {
        reason: this.reason().trim(),
        refundType: type,
        registerId: this.registers.current()?.id,
        customerId: this.needsCustomer() ? this.customer()?.id : undefined,
        items: this.lines()
          .filter((l) => l.returning > 0)
          .map((l) => ({ saleItemId: l.id, quantity: l.returning, restock: !l.damaged })),
        ...(type === 'exchange' && {
          exchange: {
            items: this.cart().map((l) => ({ variantId: l.item.variantId, quantity: l.quantity, discount: l.discount })),
            payments: this.toPay() > 0 ? resolvePayments(this.payments(), this.toPay(), true) : [],
            remainder: this.remainder(),
          },
        }),
      });
      void this.router.navigate(['/sales', this.id()]);
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'No se pudo registrar. Revisa la venta antes de repetirla.'));
    } finally {
      this.saving.set(false);
    }
  }
}
