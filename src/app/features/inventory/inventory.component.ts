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
import { SearchBoxComponent } from '../../shared/components/search-box/search-box.component';
import { SelectComponent, SelectOption } from '../../shared/components/select/select.component';
import { ConfirmationModalComponent } from '../../shared/components/confirmation-modal/confirmation-modal.component';
import { Plus, Package, DollarSign, FunnelX, Trash2 } from 'lucide-angular';
import { FileUploadService } from '../../core/services/file-upload.service';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [CommonModule, ProductListComponent, ProductFormComponent, ButtonComponent, StatsCardComponent, SearchBoxComponent, SelectComponent, ConfirmationModalComponent],
  templateUrl: './inventory.component.html',
  styleUrls: ['./inventory.component.scss']
})
export class InventoryComponent {
  // Icons
  readonly Plus = Plus;
  readonly Package = Package;
  readonly DollarSign = DollarSign;
  readonly FilterX = FunnelX;
  readonly Trash2 = Trash2;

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
  searchTerm = signal('');
  selectedCategoryFilter = signal<string>('all');
  stockFilter = signal<string>('all');
  showDeleteModal = signal(false);
  productToDelete = signal<string | null>(null);

  // Computed
  filteredProducts = computed(() => {
    let filtered = this.products();

    // Filter by search term
    const search = this.searchTerm().toLowerCase();
    if (search) {
      filtered = filtered.filter(p => 
        p.name.toLowerCase().includes(search) ||
        p.code?.toLowerCase().includes(search) ||
        p.description?.toLowerCase().includes(search)
      );
    }

    // Filter by category
    const categoryId = this.selectedCategoryFilter();
    if (categoryId !== 'all') {
      filtered = filtered.filter(p => p.categoryId === categoryId);
    }

    // Filter by stock status
    const stockStatus = this.stockFilter();
    if (stockStatus === 'low') {
      filtered = filtered.filter(p => p.minStock && p.stock <= p.minStock);
    } else if (stockStatus === 'out') {
      filtered = filtered.filter(p => p.stock === 0);
    } else if (stockStatus === 'available') {
      filtered = filtered.filter(p => p.stock > 0);
    }

    return filtered.sort((a, b) => a.name.localeCompare(b.name));
  });

  // Computed options for select
  categoryOptions = computed<SelectOption[]>(() => {
    const categories = this.categories();
    return [
      { label: 'Todas las categorías', value: 'all' },
      ...categories.map(c => ({ label: c.name, value: c.id! }))
    ];
  });

  stockOptions = computed<SelectOption[]>(() => [
    { label: 'Todos', value: 'all' },
    { label: 'Disponible', value: 'available' },
    { label: 'Stock Bajo', value: 'low' },
    { label: 'Agotado', value: 'out' }
  ]);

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
        categoryName: this.categories().find(c => c.id === productData.categoryId)?.name || ''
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

  onDeleteProduct(productId: string) {
    this.productToDelete.set(productId);
    this.showDeleteModal.set(true);
  }

  async onConfirmDelete() {
    const productId = this.productToDelete();
    if (!productId) return;

    try {
      await this.inventoryService.deleteProduct(productId);
      this.showDeleteModal.set(false);
      this.productToDelete.set(null);
    } catch (error) {
      console.error('Error deleting product:', error);
      this.errorMessage.set('Error al desactivar el producto');
    }
  }

  onCancelDelete() {
    this.showDeleteModal.set(false);
    this.productToDelete.set(null);
  }

  onSearchChange(search: string) {
    this.searchTerm.set(search);
  }

  onCategoryFilterChange(categoryId: string) {
    this.selectedCategoryFilter.set(categoryId);
  }

  onStockFilterChange(status: string) {
    this.stockFilter.set(status);
  }

  onClearFilters() {
    this.searchTerm.set('');
    this.selectedCategoryFilter.set('all');
    this.stockFilter.set('all');
  }
}
