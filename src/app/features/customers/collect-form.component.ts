import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Customer, OpenSale, PaymentMethod } from '@core/models/customer';
import { apiErrorMessage } from '@core/services/api-error';
import { ApiService } from '@core/services/api.service';
import { RegisterService } from '@core/services/register.service';
import { ButtonComponent } from '@shared/components/button/button.component';
import { FieldComponent } from '@shared/components/field/field.component';
import { ModalComponent } from '@shared/components/modal/modal.component';
import { MoneyPipe, formatMoney } from '@shared/pipes/money.pipe';

/** Abono a una venta o a toda la deuda (empieza por la cuota más vieja). */
@Component({
  selector: 'app-collect-form',
  standalone: true,
  imports: [ReactiveFormsModule, ButtonComponent, FieldComponent, ModalComponent, MoneyPipe],
  template: `
    <app-modal title="Registrar abono" [narrow]="true" (closed)="closed.emit()">
      <form class="modal-body" [formGroup]="form" (ngSubmit)="save()">
        @if (error()) {<p class="notice" role="alert">{{ error() }}</p>}
        <p class="muted">
          @if (sale(); as s) {Debe {{ s.balance | money }} de la venta {{ s.number }}.}
          @else {Debe {{ debt() | money }}. El abono empieza por la cuota más vieja.}
        </p>
        <br />
        <div class="form-grid">
          <app-field label="Valor" [required]="true" [control]="form.controls.amount">
            <input class="control" type="number" min="0" step="any" formControlName="amount" />
          </app-field>
          <app-field label="Medio de pago" [required]="true" [control]="form.controls.methodId">
            <select class="control" formControlName="methodId">
              @for (m of methods(); track m.id) {<option [value]="m.id">{{ m.name }}</option>}
            </select>
          </app-field>
          <app-field class="wide" label="Comprobante" hint="Opcional: número de Nequi, voucher…">
            <input class="control" maxlength="80" formControlName="reference" />
          </app-field>
        </div>
        <div class="modal-footer">
          <app-button variant="outline" label="Cancelar" (clicked)="closed.emit()" />
          <app-button type="submit" label="Guardar abono" [loading]="saving()" />
        </div>
      </form>
    </app-modal>
  `
})
export class CollectFormComponent implements OnInit {
  private api = inject(ApiService);
  private registers = inject(RegisterService);
  private fb = inject(NonNullableFormBuilder);

  customer = input.required<Customer>();
  sale = input<OpenSale | null>(null);
  saved = output<string>();
  closed = output<void>();

  debt = computed(() => Number(this.sale()?.balance ?? this.customer().balance));
  methods = signal<PaymentMethod[]>([]);
  saving = signal(false);
  error = signal('');
  form = this.fb.group({
    amount: this.fb.control<number | null>(null, [Validators.required, Validators.min(0.01)]),
    methodId: ['', Validators.required],
    reference: [''],
  });

  async ngOnInit() {
    this.form.controls.amount.addValidators(Validators.max(this.debt()));
    try {
      const methods = await this.api.get<PaymentMethod[]>('/payment-methods');
      this.methods.set(methods.filter((m) => m.kind !== 'store_credit'));
      this.form.controls.methodId.setValue(this.methods()[0]?.id ?? '');
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'No se pudieron cargar los medios de pago'));
    }
  }

  async save() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    const { amount, methodId, reference } = this.form.getRawValue();
    try {
      const res = await this.api.post<{ amount: string; customerBalance: string }>(
        `/customers/${this.customer().id}/payments`,
        {
          amount,
          methodId,
          reference: reference.trim() || undefined,
          saleId: this.sale()?.id,
          registerId: this.registers.current()?.id,
        },
      );
      this.saved.emit(`Abono de ${formatMoney(res.amount)} registrado. Queda debiendo ${formatMoney(res.customerBalance)}.`);
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'No se pudo registrar el abono'));
    } finally {
      this.saving.set(false);
    }
  }
}
