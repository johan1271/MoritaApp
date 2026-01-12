import { Component, inject, signal, computed, OnInit, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InventoryService } from '../../core/services/inventory.service';
import { CategoryService } from '../../core/services/category.service';
import { Product, Category } from '../../core/models';
import { ProductListComponent } from './components/product-list/product-list.component';
import { ProductFormComponent } from './components/product-form/product-form.component';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [CommonModule, ProductListComponent, ProductFormComponent],
  templateUrl: './inventory.component.html',
  styleUrls: ['./inventory.component.scss']
})
export class InventoryComponent implements OnInit {
  private inventoryService = inject(InventoryService);
  private categoryService = inject(CategoryService);

  // State
  products = signal<Product[]>([]);
  categories = signal<Category[]>([]);
  showForm = signal(false);
  selectedProduct = signal<Product | null>(null);
  errorMessage = signal('');
  selectedCategoryFilter = signal<string>('all');
  showLowStockOnly = signal(false);

  // Computed
  filteredProducts = computed(() => {
    let filtered = this.products();

    // Filter by category
    const categoryId = this.selectedCategoryFilter();
    if (categoryId !== 'all') {
      filtered = filtered.filter(p => p.categoryId === categoryId);
    }

    // Filter by low stock
    if (this.showLowStockOnly()) {
      filtered = filtered.filter(p => p.minStock && p.stock <= p.minStock);
    }

    return filtered.sort((a, b) => a.name.localeCompare(b.name));
  });

  totalValue = computed(() => {
    return this.filteredProducts().reduce((sum, p) => sum + (p.price * p.stock), 0);
  });

  lowStockCount = computed(() => {
    return this.products().filter(p => p.minStock && p.stock <= p.minStock).length;
  });

  constructor() {
    effect(() => {
      console.log(`Products: ${this.products().length}, Total Value: $${this.totalValue().toFixed(2)}, Low Stock: ${this.lowStockCount()}`);
    });
  }

  ngOnInit() {
    this.loadProducts();
    this.loadCategories();
  }

  private loadProducts() {
    this.inventoryService.getProducts().subscribe({
      next: (products) => this.products.set(products),
      error: (error) => {
        console.error('Error loading products:', error);
        this.errorMessage.set('Error loading products');
      }
    });
  }

  private loadCategories() {
    this.categoryService.getActiveCategories().subscribe({
      next: (categories) => this.categories.set(categories),
      error: (error) => console.error('Error loading categories:', error)
    });
  }

  onNewProduct() {
    this.selectedProduct.set(null);
    this.showForm.set(true);
  }

  onEditProduct(product: Product) {
    this.selectedProduct.set(product);
    this.showForm.set(true);
  }

  onCancelForm() {
    this.showForm.set(false);
    this.selectedProduct.set(null);
    this.errorMessage.set('');
  }

  async onSaveProduct(productData: any) {
    try {
      const editing = this.selectedProduct();
      
      // Upload image if provided
      let imageUrl = productData.imageUrl;
      if (productData.file) {
        imageUrl = await this.inventoryService.uploadImage(productData.file);
        
        // Delete old image if updating
        if (editing && editing.imageUrl && editing.imageUrl !== imageUrl) {
          await this.inventoryService.deleteImage(editing.imageUrl);
        }
      }
      
      delete productData.file; // Remove file from data
      const dataToSave = {
        ...productData,
        imageUrl,
      };

      if (editing && editing.id) {
        await this.inventoryService.updateProduct(editing.id, dataToSave);
      } else {
        await this.inventoryService.addProduct(dataToSave);
      }

      this.showForm.set(false);
      this.selectedProduct.set(null);
      this.errorMessage.set('');
      this.loadProducts();
    } catch (error: any) {
      this.errorMessage.set(error.message || 'Error saving product');
      throw error;
    }
  }

  async onDeleteProduct(productId: string) {
    if (confirm('Are you sure you want to delete this product?')) {
      try {
        const product = this.products().find(p => p.id === productId);
        
        // Delete image if exists
        if (product?.imageUrl) {
          await this.inventoryService.deleteImage(product.imageUrl);
        }
        
        await this.inventoryService.deleteProduct(productId);
        this.loadProducts();
      } catch (error) {
        console.error('Error deleting product:', error);
        this.errorMessage.set('Error deleting product');
      }
    }
  }

  onFilterByCategory(categoryId: string) {
    this.selectedCategoryFilter.set(categoryId);
  }

  onToggleLowStock() {
    this.showLowStockOnly.update(show => !show);
  }

  onClearFilters() {
    this.selectedCategoryFilter.set('all');
    this.showLowStockOnly.set(false);
  }
}
