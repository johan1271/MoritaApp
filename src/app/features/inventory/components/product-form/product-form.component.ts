import { Component, input, output, signal, computed, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Product, Category } from '../../../../core/models';
import { InventoryService } from '../../../../core/services/inventory.service';

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './product-form.component.html',
  styleUrls: ['./product-form.component.scss']
})
export class ProductFormComponent implements OnInit {
  private inventoryService = inject(InventoryService);

  product = input<Product | null>(null);
  categories = input.required<Category[]>();
  
  save = output<any>();
  cancel = output<void>();

  // Form state
  formData = signal({
    name: '',
    description: '',
    price: 0,
    cost: 0,
    stock: 0,
    minStock: 0,
    categoryId: '',
    categoryName: '',
    sku: '',
    barcode: '',
    imageUrl: '',
    supplierId: '',
    active: true
  });

  selectedFile = signal<File | null>(null);
  imagePreview = signal<string>('');
  uploadProgress = signal(0);
  loading = signal(false);
  errorMessage = signal('');

  // Computed
  isFormValid = computed(() => {
    const data = this.formData();
    return data.name.trim() !== '' &&
           data.description.trim() !== '' &&
           data.categoryId !== '' &&
           data.price > 0 &&
           data.stock >= 0;
  });

  ngOnInit() {
    const prod = this.product();
    if (prod) {
      this.formData.set({
        name: prod.name,
        description: prod.description,
        price: prod.price,
        cost: prod.cost || 0,
        stock: prod.stock,
        minStock: prod.minStock || 0,
        categoryId: prod.categoryId,
        categoryName: prod.categoryName,
        sku: prod.sku || '',
        barcode: prod.barcode || '',
        imageUrl: prod.imageUrl || '',
        supplierId: prod.supplierId || '',
        active: prod.active
      });
      
      if (prod.imageUrl) {
        this.imagePreview.set(prod.imageUrl);
      }
    }
  }

  updateField(field: string, value: any) {
    this.formData.update(data => ({ ...data, [field]: value }));
  }

  onCategoryChange(event: Event) {
    const select = event.target as HTMLSelectElement;
    const categoryId = select.value;
    const category = this.categories().find(c => c.id === categoryId);
    
    this.formData.update(data => ({
      ...data,
      categoryId,
      categoryName: category?.name || ''
    }));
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
    this.formData.update(data => ({ ...data, imageUrl: '' }));
  }

  async onSubmit() {
    if (!this.isFormValid()) {
      this.errorMessage.set('Please fill all required fields');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    try {
      const dataToSave = {
        ...this.formData(),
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
