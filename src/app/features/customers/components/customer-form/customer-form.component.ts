import { Component, input, output, signal, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Customer } from '../../../../core/models';
import { Save, X } from 'lucide-angular';
import { ToggleButtonComponent } from '../../../../shared/components/toggle-button/toggle-button.component';
import { ButtonComponent } from '../../../../shared/components/button/button.component';

/**
 * Presentational Component - Customer Form
 */
@Component({
  selector: 'app-customer-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ButtonComponent, ToggleButtonComponent],
  templateUrl: './customer-form.component.html',
  styleUrl: './customer-form.component.scss'
})
export class CustomerFormComponent {
  private fb = inject(FormBuilder);

  // Icons
  Save = Save;
  X = X;

  // Inputs
  customer = input<Customer | null>(null);
  loading = input<boolean>(false);

  // Outputs
  save = output<Partial<Customer>>();
  cancel = output<void>();

  // Signals
  errorMessage = signal<string>('');

  // Form
  customerForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    email: ['', [Validators.email, Validators.maxLength(100)]],
    phone: ['', [Validators.maxLength(20)]],
    address: ['', [Validators.maxLength(200)]],
    city: ['', [Validators.maxLength(100)]],
    taxId: ['', [Validators.maxLength(50)]],
    type: ['individual', [Validators.required]],
    notes: ['', [Validators.maxLength(500)]],
    active: [true]
  });


  constructor() {

    effect(() => {
      const cust = this.customer();
      if (cust) {
        this.customerForm.patchValue({
          name: cust.name,
          email: cust.email || '',
          phone: cust.phone || '',
          address: cust.address || '',
          city: cust.city || '',
          taxId: cust.taxId || '',
          type: cust.type,
          notes: cust.notes || '',
          active: cust.active
        });
      } else {
        this.customerForm.reset({
          name: '',
          email: '',
          phone: '',
          address: '',
          city: '',
          taxId: '',
          type: 'individual',
          notes: '',
          active: true
        });
      }
    });
  }

  // Form getters for validation
  get name() { return this.customerForm.get('name')!; }
  get email() { return this.customerForm.get('email')!; }
  get phone() { return this.customerForm.get('phone')!; }
  get address() { return this.customerForm.get('address')!; }
  get city() { return this.customerForm.get('city')!; }
  get taxId() { return this.customerForm.get('taxId')!; }
  get type() { return this.customerForm.get('type')!; }
  get notes() { return this.customerForm.get('notes')!; }

  onSubmit() {
    if (this.customerForm.valid) {
      this.errorMessage.set('');
      this.save.emit(this.customerForm.value);
    } else {
      this.errorMessage.set('Por favor, completa los campos requeridos correctamente.');
      this.customerForm.markAllAsTouched();
    }
  }

  onCancel() {
    this.cancel.emit();
  }

  getErrorMessage(field: string): string {
    const control = this.customerForm.get(field);
    if (control?.hasError('required')) {
      return 'Este campo es requerido';
    }
    if (control?.hasError('minlength')) {
      return `Mínimo ${control.errors?.['minlength'].requiredLength} caracteres`;
    }
    if (control?.hasError('maxlength')) {
      return `Máximo ${control.errors?.['maxlength'].requiredLength} caracteres`;
    }
    if (control?.hasError('email')) {
      return 'Correo electrónico inválido';
    }
    return '';
  }
}
