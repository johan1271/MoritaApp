import { Component, inject, signal, computed, OnInit, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InventoryService } from '../../core/services/inventory.service';
import { CategoryService } from '../../core/services/category.service';
import { Product, Category } from '../../core/models';
import { ProductListComponent } from './components/product-list/product-list.component';
import { ProductFormComponent } from './components/product-form/product-form.component';
import { SupplierService } from '../../core/services/supplier.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { StatsCardComponent } from '../../shared/components/stats-card/stats-card.component';
import { CategoryFilterComponent } from '../../shared/components/category-filter/category-filter.component';
import { Plus, Package, DollarSign, FunnelX } from 'lucide-angular';
import { FileUploadService } from '../../core/services/file-upload.service';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [CommonModule, ProductListComponent, ProductFormComponent, ButtonComponent, StatsCardComponent, CategoryFilterComponent],
  templateUrl: './inventory.component.html',
  styleUrls: ['./inventory.component.scss']
})
export class InventoryComponent {
  // Icons
  readonly Plus = Plus;
  readonly Package = Package;
  readonly DollarSign = DollarSign;
  readonly FilterX = FunnelX;

  private inventoryService = inject(InventoryService);
  private categoryService = inject(CategoryService);
  private supplierService = inject(SupplierService);
  private fileUploadService = inject(FileUploadService);

  // State
  products = this.inventoryService.products$;
  categories = this.categoryService.categories$;
  suppliers = this.supplierService.suppliers$;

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
    return this.filteredProducts().reduce((sum, p) => sum + (p.cost * p.stock), 0);
  });

  lowStockCount = computed(() => {
    return this.products().filter(p => p.minStock && p.stock <= p.minStock).length;
  });

  constructor() {
    effect(() => {
      console.log(`Products: ${this.products().length}, Total Value: $${this.totalValue().toFixed(2)}, Low Stock: ${this.lowStockCount()}`);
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
        imageUrl = await this.fileUploadService.uploadFile(productData.file, 'products');
        
        // Delete old image if updating
        if (editing && editing.imageUrl && editing.imageUrl !== imageUrl) {
          await this.fileUploadService.deleteFile(editing.imageUrl);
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
          await this.fileUploadService.deleteFile(product.imageUrl);
        }
        
        await this.inventoryService.deleteProduct(productId);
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
