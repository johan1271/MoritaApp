import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DOC_TYPES, Supplier } from '@core/models/supplier';
import { apiErrorMessage } from '@core/services/api-error';
import { ApiService } from '@core/services/api.service';
import { toBody } from '@core/services/form-values';
import { ButtonComponent } from '@shared/components/button/button.component';
import { FieldComponent } from '@shared/components/field/field.component';
import { ModalComponent } from '@shared/components/modal/modal.component';

@Component({
  selector: 'app-supplier-form',
  standalone: true,
  imports: [ReactiveFormsModule, ButtonComponent, FieldComponent, ModalComponent],
  templateUrl: './supplier-form.component.html'
})
export class SupplierFormComponent implements OnInit {
  readonly docTypes = DOC_TYPES;
  private api = inject(ApiService);
  private fb = inject(NonNullableFormBuilder);

  supplier = input<Supplier | null>(null);
  saved = output<Supplier>();
  closed = output<void>();

  saving = signal(false);
  error = signal('');
  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    docType: ['NIT'],
    docNumber: ['', [Validators.pattern(/^\s*[A-Za-z0-9-]{3,20}\s*$/)]],
    contactName: [''],
    phone: ['', [Validators.pattern(/^\s*\+?[0-9 ()-]{7,20}\s*$/)]],
    email: ['', [Validators.email]],
    website: [''],
    address: [''],
    city: [''],
    paymentTermsDays: [0, [Validators.required, Validators.min(0), Validators.max(365)]],
    notes: [''],
    isActive: [true],
  });

  ngOnInit() {
    const s = this.supplier();
    if (s) this.form.reset(Object.fromEntries(Object.entries(s).filter(([, v]) => v !== null)));
  }

  async save() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    const body = toBody(this.form.getRawValue());
    const id = this.supplier()?.id;
    try {
      this.saved.emit(
        await (id ? this.api.patch<Supplier>(`/suppliers/${id}`, body) : this.api.post<Supplier>('/suppliers', body)),
      );
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'No se pudo guardar el proveedor'));
    } finally {
      this.saving.set(false);
    }
  }
}
