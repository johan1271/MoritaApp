import { Component, computed, input, output, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup, ReactiveFormsModule, NonNullableFormBuilder, Validators } from '@angular/forms';
import { Product, Category } from '@core/models';
import { Supplier } from '@core/models/supplier';
import { ProductFormData, ProductFormGroup } from '../../models/product-form';
import { ToggleButtonComponent } from '@shared/components/toggle-button/toggle-button.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { ImageSelectorComponent } from '@shared/components/image-selector/image-selector.component';
import { InputTextComponent } from '@shared/components/input-text/input-text.component';
import { InputNumberComponent } from '@shared/components/input-number/input-number.component';
import { Save, X } from 'lucide-angular';

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ToggleButtonComponent, ButtonComponent, ImageSelectorComponent, InputTextComponent, InputNumberComponent],
  templateUrl: './product-form.component.html',
  styleUrls: ['./product-form.component.scss']
})
export class ProductFormComponent implements OnInit {
  fb = inject(NonNullableFormBuilder);

  // Icons
  readonly Save = Save;
  readonly X = X;

  productForm: FormGroup<ProductFormGroup> = this.fb.group({
    code: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(40), Validators.pattern(/^[A-Za-z0-9._-]+$/)]],
    name: ['', [Validators.required, Validators.minLength(3)]],
    description: ['', [Validators.minLength(10)]],
    price: [0, [Validators.required, Validators.min(0.01)]],
    cost: [0, [Validators.required, Validators.min(0)]],
    stock: [0, [Validators.required, Validators.min(0)]],
    minStock: [0, [Validators.required, Validators.min(0)]],
    categoryId: ['', [Validators.required]],
    supplierId: [''],
    active: [true]
  });

  product = input<Product | null>(null);
  categories = input.required<Category[]>();
  suppliers = input<Supplier[]>([]);
  saving = input<boolean>(false);

  /** Foto nueva; null la quita; sin definir, queda la que tenga. */
  photo: File | null | undefined;

  save = output<ProductFormData>();
  cancel = output<void>();

  /** Las activas, más la que ya tenga el producto aunque esté inactiva. */
  selectableCategories = computed(() =>
    this.categories().filter(c => c.active || c.id === this.product()?.categoryId)
  );

  /** Los activos, más el que ya tenga el producto. */
  selectableSuppliers = computed(() =>
    this.suppliers().filter(s => s.isActive || s.id === this.product()?.supplierId)
  );

  /** El costo es el promedio de las entradas: solo se escribe cuando no hay existencias. */
  costLocked = computed(() => (this.product()?.stock ?? 0) !== 0);
  /** Con varias variantes, el stock mostrado es la suma: se corrige por variante. */
  stockLocked = computed(() => (this.product()?.variantCount ?? 1) > 1);

  // Getters for form controls
  get code() { return this.productForm.controls.code; }
  get name() { return this.productForm.controls.name; }
  get description() { return this.productForm.controls.description; }
  get price() { return this.productForm.controls.price; }
  get cost() { return this.productForm.controls.cost; }
  get stock() { return this.productForm.controls.stock; }
  get minStock() { return this.productForm.controls.minStock; }
  get categoryId() { return this.productForm.controls.categoryId; }
  get active() { return this.productForm.controls.active; }

  getErrorMessage(controlName: keyof ProductFormGroup): string {
    const control = this.productForm.get(controlName as string);
    if (!control || !control.errors || !control.touched) return '';

    const errors = control.errors;
    if (errors['required']) return 'Este campo es requerido';
    if (errors['minlength']) {
      const minLength = errors['minlength'].requiredLength;
      return `Mínimo ${minLength} caracteres`;
    }
    if (errors['min']) {
      const min = errors['min'].min;
      return `El valor mínimo es ${min}`;
    }
    if (errors['maxlength']) return `Máximo ${errors['maxlength'].requiredLength} caracteres`;
    if (errors['pattern']) return 'Solo letras, números, punto, guion y guion bajo (sin espacios)';
    return '';
  }

  ngOnInit() {
    const prod = this.product();
    if (prod) {
      this.productForm.patchValue({
        code: prod.code,
        name: prod.name,
        description: prod.description,
        price: prod.price,
        cost: prod.cost || 0,
        stock: prod.stock,
        minStock: prod.minStock || 0,
        categoryId: prod.categoryId,
        supplierId: prod.supplierId ?? '',
        active: prod.active
      });
    }
  }

  onSubmit() {
    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      return;
    }
    this.save.emit({ ...this.productForm.getRawValue(), photo: this.photo });
  }

  onCancel() {
    this.cancel.emit();
  }
}
