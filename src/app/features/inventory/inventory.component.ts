import { Component, inject, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { InventoryService, ProductInput } from '@core/services/inventory.service';
import { CategoryService } from '@core/services/category.service';
import { AuthService } from '@core/services/auth.service';
import { apiErrorMessage } from '@core/services/api-error';
import { Product } from '@core/models';
import { Attribute } from '@core/models/attribute';
import { Supplier } from '@core/models/supplier';
import { SellablesService } from '@core/services/sellables.service';
import { CatalogTabsComponent } from '@shared/components/catalog-tabs/catalog-tabs.component';
import { ApiService } from '@core/services/api.service';
import { MoneyPipe } from '@shared/pipes/money.pipe';
import { ProductListComponent } from './components/product-list/product-list.component';
import { ProductFormComponent } from './components/product-form/product-form.component';
import { Option, UI } from '@ui';
import { Rows3, Plus } from 'lucide-angular';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [MoneyPipe, CatalogTabsComponent, ProductListComponent, ProductFormComponent, UI],
  templateUrl: './inventory.component.html'
})
export class InventoryComponent {
  // Icons
  readonly Plus = Plus;
  readonly Several = Rows3;

  readonly router = inject(Router);
  private inventoryService = inject(InventoryService);
  private categoryService = inject(CategoryService);
  private authService = inject(AuthService);
  private api = inject(ApiService);
  private sellables = inject(SellablesService);

  canManage = computed(() => this.authService.can('catalog.manage'));

  // State
  products = this.inventoryService.products$;
  categories = this.categoryService.categories$;
  suppliers = signal<Supplier[]>([]);
  attributes = signal<Attribute[]>([]);

  showForm = signal(false);
  saving = signal(false);
  selectedProduct = signal<Product | null>(null);
  copyOf = signal<Product | null>(null);
  errorMessage = signal('');
  searchTerm = signal('');
  selectedCategoryFilter = signal<string>('all');
  stockFilter = signal<string>('all');
  productToDelete = signal<string | null>(null);

  // Computed
  filteredProducts = computed(() => {
    let filtered = this.products();

    // Filter by search term
    const search = this.searchTerm().toLowerCase();
    if (search) {
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(search) ||
        p.variants.some(v => `${v.code} ${v.name}`.toLowerCase().includes(search)) ||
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
      filtered = filtered.filter(p => this.isLow(p));
    } else if (stockStatus === 'out') {
      filtered = filtered.filter(p => p.stock <= 0);
    } else if (stockStatus === 'available') {
      filtered = filtered.filter(p => p.stock > 0);
    }

    return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  });

  // Computed options for select
  categoryOptions = computed<Option[]>(() => {
    const categories = this.categories();
    return [
      { label: 'Todas las categorías', value: 'all' },
      ...categories.map(c => ({ label: c.name, value: c.id! }))
    ];
  });

  readonly stockOptions: Option[] = [
    { label: 'Todos', value: 'all' },
    { label: 'Con existencias', value: 'available' },
    { label: 'Por agotarse', value: 'low' },
    { label: 'Agotado', value: 'out' }
  ];

  filtering = computed(() => !!this.searchTerm() || this.selectedCategoryFilter() !== 'all' || this.stockFilter() !== 'all');

  totalValue = computed(() => {
    return this.filteredProducts()
      // Un kit no tiene existencias propias: ya cuentan sus piezas.
      .filter(p => p.type !== 'bundle')
      .reduce((sum, p) => sum + p.variants.reduce((s, v) => s + v.cost * v.stock, 0), 0);
  });

  lowStockCount = computed(() => {
    return this.products().filter(p => p.active && this.isLow(p)).length;
  });

  /** Alguna variante llegó a su mínimo. */
  private isLow = (p: Product) => p.variants.some(v => v.minStock > 0 && v.stock <= v.minStock);

  constructor() {
    this.load();
  }

  private async load() {
    try {
      await Promise.all([
        this.inventoryService.load(),
        this.categoryService.load(),
        ...(this.canManage() ? [this.loadFormOptions()] : []),
      ]);
    } catch (error) {
      this.errorMessage.set(apiErrorMessage(error, 'No se pudieron cargar los productos'));
    }
  }

  /** Lo que solo necesita quien edita: proveedores, atributos y piezas para kits. */
  private async loadFormOptions() {
    const [suppliers, attributes] = await Promise.all([
      this.api.all<Supplier>('/suppliers'),
      this.api.get<Attribute[]>('/attributes'),
      this.sellables.load(),
    ]);
    this.suppliers.set(suppliers);
    this.attributes.set(attributes);
  }

  /** En blanco, o a partir de otro. */
  onNewProduct(copyOf: Product | null = null) {
    this.errorMessage.set('');
    this.copyOf.set(copyOf);
    this.selectedProduct.set(null);
    this.showForm.set(true);
  }

  onEditProduct(product: Product) {
    this.errorMessage.set('');
    this.selectedProduct.set(product);
    this.showForm.set(true);
  }

  onCancelForm() {
    this.showForm.set(false);
    this.selectedProduct.set(null);
    this.errorMessage.set('');
  }

  async onSaveProduct(data: ProductInput) {
    const editing = this.selectedProduct();
    this.saving.set(true);
    this.errorMessage.set('');
    try {
      if (editing) {
        await this.inventoryService.updateProduct(editing, data);
      } else {
        await this.inventoryService.addProduct(data);
      }
      this.showForm.set(false);
      this.selectedProduct.set(null);
      void this.sellables.load().catch(() => {});
    } catch (error) {
      const fallback = error instanceof Error ? error.message : 'Error al guardar el producto';
      this.errorMessage.set(apiErrorMessage(error, fallback));
      // Lo guardado a medias ya está en la lista: el siguiente intento compara contra eso.
      if (editing) {
        this.selectedProduct.set(this.products().find(p => p.id === editing.id) ?? editing);
      }
    } finally {
      this.saving.set(false);
    }
  }

  onDeleteProduct(productId: string) {
    this.productToDelete.set(productId);
  }

  async onConfirmDelete() {
    const productId = this.productToDelete();
    if (!productId) return;

    try {
      await this.inventoryService.deactivateProduct(productId);
    } catch (error) {
      this.errorMessage.set(apiErrorMessage(error, 'Error al desactivar el producto'));
    } finally {
      this.productToDelete.set(null);
    }
  }

  onClearFilters() {
    this.searchTerm.set('');
    this.selectedCategoryFilter.set('all');
    this.stockFilter.set('all');
  }
}
