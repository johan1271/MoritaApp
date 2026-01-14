import { Component, input, output, signal, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup, ReactiveFormsModule, NonNullableFormBuilder, Validators } from '@angular/forms';
import { Supplier } from '../../../../core/models';
import { ToggleButtonComponent } from '../../../../shared/components/toggle-button/toggle-button.component';
import { ButtonComponent } from '../../../../shared/components/button/button.component';
import { InputTextComponent } from '../../../../shared/components/input-text/input-text.component';
import { Save, X } from 'lucide-angular';

interface SupplierFormGroup {
  name: any;
  email: any;
  phone: any;
  website: any;
  address: any;
  city: any;
  country: any;
  contactPerson: any;
  notes: any;
  active: any;
}

/**
 * Presentational Component - Supplier Form
 */
@Component({
  selector: 'app-supplier-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ToggleButtonComponent, ButtonComponent, InputTextComponent],
  templateUrl: './supplier-form.component.html',
  styleUrl: './supplier-form.component.scss'
})
export class SupplierFormComponent implements OnInit {
  fb = inject(NonNullableFormBuilder);

  // Icons
  readonly Save = Save;
  readonly X = X;

  supplierForm: FormGroup<SupplierFormGroup> = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.email]],
    phone: [''],
    website: [''],
    address: [''],
    city: [''],
    country: [''],
    contactPerson: [''],
    notes: [''],
    active: [true]
  });

  supplier = input<Supplier | null>(null);
  loading = input<boolean>(false);
  
  save = output<any>();
  cancel = output<void>();

  // Getters for form controls
  get name() { return this.supplierForm.controls.name; }
  get email() { return this.supplierForm.controls.email; }
  get phone() { return this.supplierForm.controls.phone; }
  get website() { return this.supplierForm.controls.website; }
  get address() { return this.supplierForm.controls.address; }
  get city() { return this.supplierForm.controls.city; }
  get country() { return this.supplierForm.controls.country; }
  get contactPerson() { return this.supplierForm.controls.contactPerson; }
  get notes() { return this.supplierForm.controls.notes; }
  get active() { return this.supplierForm.controls.active; }

  getErrorMessage(controlName: keyof SupplierFormGroup): string {
    const control = this.supplierForm.get(controlName as string);
    if (!control || !control.errors || !control.touched) return '';

    const errors = control.errors;
    if (errors['required']) return 'Este campo es requerido';
    if (errors['minlength']) {
      const minLength = errors['minlength'].requiredLength;
      return `Mínimo ${minLength} caracteres`;
    }
    if (errors['email']) return 'Email inválido';
    return '';
  }

  ngOnInit() {
    const sup = this.supplier();
    if (sup) {
      this.supplierForm.patchValue({
        name: sup.name,
        email: sup.email || '',
        phone: sup.phone || '',
        website: sup.website || '',
        address: sup.address || '',
        city: sup.city || '',
        country: sup.country || '',
        contactPerson: sup.contactPerson || '',
        notes: sup.notes || '',
        active: sup.active
      });
    }
  }

  onSubmit() {
    if (this.supplierForm.valid) {
      this.save.emit(this.supplierForm.getRawValue());
    } else {
      this.supplierForm.markAllAsTouched();
    }
  }

  onCancel() {
    this.cancel.emit();
  }
}
