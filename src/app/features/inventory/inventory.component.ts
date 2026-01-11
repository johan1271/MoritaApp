import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { InventoryService } from '../../core/services/inventory.service';
import { Product } from '../../core/models';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="inventory-container">
      <div class="header">
        <h1>Inventory Management</h1>
        <button class="btn btn-primary" (click)="toggleForm()">
          {{ showForm() ? 'Cancel' : 'Add Product' }}
        </button>
      </div>

      @if (showForm()) {
        <div class="product-form">
          <h3>{{ editingProduct() ? 'Edit Product' : 'Add New Product' }}</h3>
          <form (ngSubmit)="onSubmit()" #productForm="ngForm">
            <div class="form-row">
              <div class="form-group">
                <label for="name">Product Name *</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  [(ngModel)]="formData.name"
                  required
                  class="form-control"
                />
              </div>
              <div class="form-group">
                <label for="category">Category *</label>
                <input
                  type="text"
                  id="category"
                  name="category"
                  [(ngModel)]="formData.categoryName"
                  required
                  class="form-control"
                />
              </div>
            </div>

            <div class="form-group">
              <label for="description">Description *</label>
              <textarea
                id="description"
                name="description"
                [(ngModel)]="formData.description"
                required
                class="form-control"
                rows="3"
              ></textarea>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label for="price">Price *</label>
                <input
                  type="number"
                  id="price"
                  name="price"
                  [(ngModel)]="formData.price"
                  required
                  min="0"
                  step="0.01"
                  class="form-control"
                />
              </div>
              <div class="form-group">
                <label for="stock">Stock *</label>
                <input
                  type="number"
                  id="stock"
                  name="stock"
                  [(ngModel)]="formData.stock"
                  required
                  min="0"
                  class="form-control"
                />
              </div>
            </div>

            <div class="form-group">
              <label for="imageFile">Product Image</label>
              <input
                type="file"
                id="imageFile"
                name="imageFile"
                (change)="onFileSelected($event)"
                accept="image/*"
                class="form-control"
              />
              @if (imagePreview()) {
                <div class="image-preview">
                  <img [src]="imagePreview()" alt="Preview" />
                  <button type="button" class="btn btn-sm btn-danger" (click)="clearImage()">Remove</button>
                </div>
              }
              @if (uploadProgress() > 0 && uploadProgress() < 100) {
                <div class="progress-bar">
                  <div class="progress-fill" [style.width.%]="uploadProgress()"></div>
                </div>
              }
            </div>

            @if (errorMessage()) {
              <div class="error-message">{{ errorMessage() }}</div>
            }

            <div class="form-actions">
              <button type="submit" class="btn btn-primary" [disabled]="!productForm.valid || loading()">
                {{ loading() ? 'Saving...' : 'Save Product' }}
              </button>
            </div>
          </form>
        </div>
      }

      <div class="products-table">
        <table>
          <thead>
            <tr>
              <th>Image</th>
              <th>Name</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (product of products(); track product.id) {
              <tr>
                <td>
                  @if (product.imageUrl) {
                    <img [src]="product.imageUrl" alt="{{ product.name }}" class="product-thumbnail">
                  } @else {
                    <span class="no-image">No image</span>
                  }
                </td>
                <td>{{ product.name }}</td>
                <td>{{ product.categoryName }}</td>
                <td>\${{ product.price.toFixed(2) }}</td>
                <td [class.low-stock]="product.stock < 10">{{ product.stock }}</td>
                <td class="actions">
                  <button class="btn btn-sm btn-secondary" (click)="editProduct(product)">Edit</button>
                  <button class="btn btn-sm btn-danger" (click)="deleteProduct(product.id!)">Delete</button>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="6" class="empty-message">No products found. Add your first product!</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .inventory-container {
      padding: 2rem;
      max-width: 1200px;
      margin: 0 auto;
    }

    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 2rem;
    }

    h1 {
      color: #333;
      margin: 0;
    }

    .product-form {
      background: white;
      padding: 2rem;
      border-radius: 8px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
      margin-bottom: 2rem;
    }

    h3 {
      margin-top: 0;
      color: #333;
    }

    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
    }

    .form-group {
      margin-bottom: 1rem;
    }

    label {
      display: block;
      margin-bottom: 0.5rem;
      color: #555;
      font-weight: 500;
    }

    .form-control {
      width: 100%;
      padding: 0.75rem;
      border: 1px solid #ddd;
      border-radius: 4px;
      font-size: 1rem;
      box-sizing: border-box;
    }

    textarea.form-control {
      resize: vertical;
    }

    .form-control:focus {
      outline: none;
      border-color: #007bff;
    }

    .form-actions {
      display: flex;
      gap: 1rem;
      margin-top: 1rem;
    }

    .products-table {
      background: white;
      border-radius: 8px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
      overflow: hidden;
    }

    table {
      width: 100%;
      border-collapse: collapse;
    }

    thead {
      background: #f8f9fa;
    }

    th, td {
      padding: 1rem;
      text-align: left;
      border-bottom: 1px solid #dee2e6;
    }

    th {
      font-weight: 600;
      color: #495057;
    }

    .product-thumbnail {
      width: 50px;
      height: 50px;
      object-fit: cover;
      border-radius: 4px;
      border: 1px solid #ddd;
    }

    .no-image {
      font-size: 0.75rem;
      color: #6c757d;
      font-style: italic;
    }

    .low-stock {
      color: #dc3545;
      font-weight: 600;
    }

    .actions {
      display: flex;
      gap: 0.5rem;
    }

    .btn {
      padding: 0.5rem 1rem;
      border: none;
      border-radius: 4px;
      font-size: 1rem;
      cursor: pointer;
      transition: background 0.3s;
    }

    .btn-primary {
      background: #007bff;
      color: white;
    }

    .btn-primary:hover:not(:disabled) {
      background: #0056b3;
    }

    .btn-secondary {
      background: #6c757d;
      color: white;
    }

    .btn-secondary:hover {
      background: #5a6268;
    }

    .btn-danger {
      background: #dc3545;
      color: white;
    }

    .btn-danger:hover {
      background: #c82333;
    }

    .btn-sm {
      padding: 0.25rem 0.75rem;
      font-size: 0.875rem;
    }

    .btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .error-message {
      color: #dc3545;
      margin-bottom: 1rem;
      padding: 0.5rem;
      background: #f8d7da;
      border-radius: 4px;
      font-size: 0.9rem;
    }

    .empty-message {
      text-align: center;
      color: #6c757d;
      font-style: italic;
    }

    .image-preview {
      margin-top: 0.5rem;
      position: relative;
      display: inline-block;
    }

    .image-preview img {
      max-width: 200px;
      max-height: 200px;
      border-radius: 4px;
      border: 1px solid #ddd;
    }

    .image-preview button {
      position: absolute;
      top: -8px;
      right: -8px;
      background: #dc3545;
      color: white;
      border: none;
      border-radius: 50%;
      width: 24px;
      height: 24px;
      cursor: pointer;
      font-size: 16px;
      line-height: 1;
      padding: 0;
    }

    .image-preview button:hover {
      background: #c82333;
    }

    .progress-bar {
      width: 100%;
      height: 4px;
      background: #e9ecef;
      border-radius: 2px;
      overflow: hidden;
      margin-top: 0.5rem;
    }

    .progress-fill {
      height: 100%;
      background: #007bff;
      transition: width 0.3s ease;
    }
  `]
})
export class InventoryComponent implements OnInit {
  private inventoryService = inject(InventoryService);

  products = signal<Product[]>([]);
  showForm = signal(false);
  loading = signal(false);
  errorMessage = signal('');
  editingProduct = signal<Product | null>(null);
  selectedFile = signal<File | null>(null);
  imagePreview = signal<string>('');
  uploadProgress = signal<number>(0);

  formData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'> = {
    name: '',
    description: '',
    price: 0,
    stock: 0,
    categoryId: '',
    categoryName: '',
    supplierId: '',
    active: false,
    imageUrl: ''
  };

  ngOnInit() {
    this.loadProducts();
  }

  loadProducts() {
    this.inventoryService.getProducts().subscribe({
      next: (products) => this.products.set(products),
      error: (error) => console.error('Error loading products:', error)
    });
  }

  toggleForm() {
    this.showForm.update(show => !show);
    if (!this.showForm()) {
      this.resetForm();
    }
  }

  editProduct(product: Product) {
    this.editingProduct.set(product);
    this.formData = {
      name: product.name,
      description: product.description,
      price: product.price,
      stock: product.stock,
      categoryId: product.categoryId,
      categoryName: product.categoryName,
      supplierId: product.supplierId,
      active: product.active,
      imageUrl: product.imageUrl || ''
    };
    // If editing product has an image, show it as preview
    if (product.imageUrl) {
      this.imagePreview.set(product.imageUrl);
    }
    this.showForm.set(true);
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
    this.formData.imageUrl = '';
    this.uploadProgress.set(0);
  }

  async onSubmit() {
    this.loading.set(true);
    this.errorMessage.set('');

    try {
      // Upload image if a new file was selected
      if (this.selectedFile()) {
        this.uploadProgress.set(1);
        const imageUrl = await this.inventoryService.uploadImage(this.selectedFile()!);
        this.formData.imageUrl = imageUrl;
        this.uploadProgress.set(100);
        
        // Delete old image if updating product
        const editing = this.editingProduct();
        if (editing && editing.imageUrl && editing.imageUrl !== imageUrl) {
          await this.inventoryService.deleteImage(editing.imageUrl);
        }
      }

      const editing = this.editingProduct();
      if (editing && editing.id) {
        await this.inventoryService.updateProduct(editing.id, this.formData);
      } else {
        await this.inventoryService.addProduct(this.formData);
      }
      this.resetForm();
      this.showForm.set(false);
    } catch (error: any) {
      this.errorMessage.set(error.message || 'Error saving product');
    } finally {
      this.loading.set(false);
      this.uploadProgress.set(0);
    }
  }

  async deleteProduct(productId: string) {
    if (confirm('Are you sure you want to delete this product?')) {
      try {
        await this.inventoryService.deleteProduct(productId);
      } catch (error) {
        console.error('Error deleting product:', error);
      }
    }
  }

  resetForm() {
    this.formData = {
      name: '',
      description: '',
      price: 0,
      stock: 0,
      categoryId: '',
      categoryName: '',
      supplierId: '',
      active: false,
      imageUrl: ''
    };
    this.editingProduct.set(null);
    this.clearImage();
  }
}
