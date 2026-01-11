import { Component, input, output, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Customer } from '../../../../core/models';

/**
 * Presentational Component - Customer Form
 */
@Component({
  selector: 'app-customer-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './customer-form.component.html',
  styleUrl: './customer-form.component.scss'
})
export class CustomerFormComponent {
  customer = input<Customer | null>(null);
  loading = input<boolean>(false);
  
  save = output<Partial<Customer>>();
  cancel = output<void>();

  formData = signal({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    taxId: '',
    type: 'individual' as 'individual' | 'business',
    notes: '',
    active: true
  });

  constructor() {
    effect(() => {
      const cust = this.customer();
      if (cust) {
        this.formData.set({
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
        this.resetForm();
      }
    });
  }

  onSubmit() {
    if (this.formData().name.trim()) {
      this.save.emit(this.formData());
    }
  }

  onCancel() {
    this.cancel.emit();
    this.resetForm();
  }

  updateField<K extends keyof typeof this.formData.prototype>(
    field: K,
    value: any
  ) {
    this.formData.update(data => ({ ...data, [field]: value }));
  }

  private resetForm() {
    this.formData.set({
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
}
