import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Customer } from '@core/models/customer';
import { DOC_TYPES } from '@core/models/supplier';
import { apiErrorMessage } from '@core/services/api-error';
import { ApiService } from '@core/services/api.service';
import { toBody } from '@core/services/form-values';
import { ButtonComponent } from '@shared/components/button/button.component';
import { FieldComponent } from '@shared/components/field/field.component';
import { ModalComponent } from '@shared/components/modal/modal.component';

@Component({
  selector: 'app-customer-form',
  standalone: true,
  imports: [ReactiveFormsModule, ButtonComponent, FieldComponent, ModalComponent],
  templateUrl: './customer-form.component.html'
})
export class CustomerFormComponent implements OnInit {
  readonly docTypes = DOC_TYPES;
  private api = inject(ApiService);
  private fb = inject(NonNullableFormBuilder);

  customer = input<Customer | null>(null);
  saved = output<Customer>();
  closed = output<void>();

  saving = signal(false);
  error = signal('');
  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    docType: ['CC'],
    docNumber: ['', [Validators.required, Validators.pattern(/^\s*[A-Za-z0-9-]{3,20}\s*$/)]],
    phone: ['', [Validators.pattern(/^\s*\+?[0-9 ()-]{7,20}\s*$/)]],
    email: ['', [Validators.email]],
    birthday: [''],
    creditLimit: [0, [Validators.required, Validators.min(0)]],
    creditDays: [30, [Validators.required, Validators.min(0), Validators.max(365)]],
    creditStatus: ['active' as Customer['creditStatus']],
    dataConsent: [false],
    notes: [''],
  });

  ngOnInit() {
    const c = this.customer();
    if (!c) return;
    this.form.reset({
      name: c.name,
      docType: c.docType,
      docNumber: c.docNumber,
      phone: c.phone ?? '',
      email: c.email ?? '',
      birthday: c.birthday ?? '',
      creditLimit: Number(c.creditLimit),
      creditDays: c.creditDays,
      creditStatus: c.creditStatus,
      dataConsent: !!c.dataConsentAt,
      notes: c.notes ?? '',
    });
  }

  async save() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    const { dataConsent, ...values } = this.form.getRawValue();
    const current = this.customer();
    // Si no cambió, no se envía: la autorización conserva la fecha en que se dio.
    const body = { ...toBody(values), ...(dataConsent !== !!current?.dataConsentAt && { dataConsent }) };
    try {
      this.saved.emit(
        await (current
          ? this.api.patch<Customer>(`/customers/${current.id}`, body)
          : this.api.post<Customer>('/customers', body)),
      );
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'No se pudo guardar el cliente'));
    } finally {
      this.saving.set(false);
    }
  }
}
