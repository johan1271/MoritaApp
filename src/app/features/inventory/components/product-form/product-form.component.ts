import { Component, input, output, signal, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup, ReactiveFormsModule, NonNullableFormBuilder, Validators } from '@angular/forms';
import { Product, Category } from '../../../../core/models';
import { ProductFormGroup } from '../../models/product-form';

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './product-form.component.html',
  styleUrls: ['./product-form.component.scss']
})
export class ProductFormComponent implements OnInit {
  fb = inject(NonNullableFormBuilder);

  productForm: FormGroup<ProductFormGroup> = this.fb.group({
    code: ['', [Validators.required, Validators.minLength(3)]],
    name: ['', [Validators.required, Validators.minLength(3)]],
    description: ['', [Validators.minLength(10)]],
    price: [0, [Validators.required, Validators.min(0.01)]],
    cost: [0, [Validators.min(0)]],
    stock: [0, [Validators.required, Validators.min(0)]],
    minStock: [0, [Validators.min(0)]],
    categoryId: ['', [Validators.required]],
    imageUrl: [''],
    supplierId: [''],
    active: [true]
  });

  product = input<Product | null>(null);
  categories = input.required<Category[]>();
  suppliers = input.required<any[]>(); 
  
  save = output<any>();
  cancel = output<void>();

  selectedFile = signal<File | null>(null);
  imagePreview = signal<string>('');
  uploadProgress = signal(0);
  loading = signal(false);
  errorMessage = signal('');

  // Getters for form controls
  get code() { return this.productForm.controls.code; }
  get name() { return this.productForm.controls.name; }
  get description() { return this.productForm.controls.description; }
  get price() { return this.productForm.controls.price; }
  get cost() { return this.productForm.controls.cost; }
  get stock() { return this.productForm.controls.stock; }
  get minStock() { return this.productForm.controls.minStock; }
  get categoryId() { return this.productForm.controls.categoryId; }
  get imageUrl() { return this.productForm.controls.imageUrl; }
  get supplierId() { return this.productForm.controls.supplierId; }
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
    if (errors['email']) return 'Email inválido';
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
        imageUrl: prod.imageUrl || '',
        supplierId: prod.supplierId || '',
        active: prod.active
      });
      
      if (prod.imageUrl) {
        this.imagePreview.set(prod.imageUrl);
      }
    }
  }

  onSupplierChange(event: Event) {
    const select = event.target as HTMLSelectElement;
    const supplierId = select.value;
    this.productForm.patchValue({ supplierId });
  }

  onCategoryChange(event: Event) {
    const select = event.target as HTMLSelectElement;
    const categoryId = select.value;
    const category = this.categories().find(c => c.id === categoryId);
    
    this.productForm.patchValue({
      categoryId,
    });
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      
      // Validate file type
      if (!file.type.startsWith('image/')) {
        this.errorMessage.set('Please select an image file');
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        this.errorMessage.set('Image size must be less than 5MB');
        return;
      }

      this.selectedFile.set(file);
      this.errorMessage.set('');

      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        this.imagePreview.set(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  }

  clearImage() {
    this.selectedFile.set(null);
    this.imagePreview.set('');
    this.productForm.patchValue({ imageUrl: '' });
  }

  async onSubmit() {
    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      this.errorMessage.set('Por favor completa todos los campos requeridos correctamente');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    try {
      const dataToSave = {
        ...this.productForm.getRawValue(),
        file: this.selectedFile()
      };
      this.save.emit(dataToSave);
    } catch (error: any) {
      this.errorMessage.set(error.message || 'Error saving product');
      this.loading.set(false);
    }
  }

  onCancel() {
    this.cancel.emit();
  }
}
