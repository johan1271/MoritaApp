import { Component, inject, signal, computed, OnInit, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InventoryService } from '@core/services/inventory.service';
import { CategoryService } from '@core/services/category.service';
import { SupplierService } from '@core/services/supplier.service';
import { FileUploadService } from '@core/services/file-upload.service';
import { Product, Category } from '@core/models';
import { ProductListComponent } from './components/product-list/product-list.component';
import { ProductFormComponent } from './components/product-form/product-form.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { StatsCardComponent } from '@shared/components/stats-card/stats-card.component';
import { SearchBoxComponent } from '@shared/components/search-box/search-box.component';
import { SelectComponent, SelectOption } from '@shared/components/select/select.component';
import { ConfirmationModalComponent } from '@shared/components/confirmation-modal/confirmation-modal.component';
import { Plus, Package, DollarSign, FunnelX, Trash2 } from 'lucide-angular';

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

  // ========================================
  // TEMPORARY METHOD - DELETE AFTER USE
  // ========================================
  async seedProducts() {
    console.log('🚀 Iniciando carga de productos...');
    
    const suppliers = this.suppliers();
    const categories = this.categories();
    
    if (suppliers.length === 0) {
      alert('⚠️ Debes crear proveedores primero');
      return;
    }
    if (categories.length === 0) {
      alert('⚠️ Debes crear categorías primero');
      return;
    }

    // Log available categories to help user
    console.log('📂 Categorías disponibles:', categories.map(c => c.name).join(', '));

    // Distribute suppliers
    const getSupplier = (index: number) => suppliers[index % suppliers.length];
    
    // Helper to find category by name (case insensitive, partial match)
    const findCategory = (searchTerms: string[]) => {
      for (const term of searchTerms) {
        const found = categories.find(c => 
          c.name.toLowerCase().includes(term.toLowerCase())
        );
        if (found) return found;
      }
      return categories[0]; // fallback to first category
    };

    // Products organized by jewelry categories
    const juegosJoyeriaCategory = findCategory(['juegos', 'sets', 'joyería']);
    const anillosCategory = findCategory(['anillo']);
    const dijesCategory = findCategory(['dijes', 'pendientes', 'decorativos']);
    const piercingsCategory = findCategory(['piercing', 'corporal']);
    const brochesCategory = findCategory(['broches', 'prendedores']);
    const gemelosCategory = findCategory(['gemelos', 'mancuernillas']);
    const chokeresCategory = findCategory(['chokeres', 'gargantillas', 'ajustadas']);
    const toillerasCategory = findCategory(['tobilleras', 'tobillo']);
    const toposCategory = findCategory(['topos', 'aretes pequeños']);
    const pasadoresCategory = findCategory(['pasadores', 'cabello']);
    const collaresCategory = findCategory(['collares', 'elegantes']);
    const aretesCategory = findCategory(['aretes', 'pendientes', 'diversos']);
    const relojesCategory = findCategory(['relojes', 'tiempo']);
    const pulserasCategory = findCategory(['pulseras', 'brazaletes']);

    const sampleProducts = [
      // JUEGOS Y SETS DE JOYERÍA (3 productos)
      {
        name: 'Set Collar y Aretes Cristal',
        code: 'SET-001',
        description: 'Conjunto elegante de collar y aretes con cristales brillantes',
        categoryId: juegosJoyeriaCategory.id!,
        categoryName: juegosJoyeriaCategory.name,
        supplierId: getSupplier(1).id!,
        cost: 18.50,
        price: 39.99,
        stock: 15,
        minStock: 3,
        imageUrl: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=400',
        active: true
      },
      {
        name: 'Set Anillo y Pulsera Plata',
        code: 'SET-002',
        description: 'Combo de anillo y pulsera en plata 925',
        categoryId: juegosJoyeriaCategory.id!,
        categoryName: juegosJoyeriaCategory.name,
        supplierId: getSupplier(2).id!,
        cost: 25.00,
        price: 54.99,
        stock: 12,
        minStock: 3,
        imageUrl: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=400',
        active: true
      },

      // ANILLOS (4 productos)
      {
        name: 'Anillo Solitario Circonita',
        code: 'ANI-001',
        description: 'Anillo estilo compromiso con circonita central',
        categoryId: anillosCategory.id!,
        categoryName: anillosCategory.name,
        supplierId: getSupplier(1).id!,
        cost: 15.00,
        price: 32.99,
        stock: 25,
        minStock: 5,
        imageUrl: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=400',
        active: true
      },
      {
        name: 'Anillo Minimalista Acero',
        code: 'ANI-002',
        description: 'Anillo fino minimalista de acero inoxidable',
        categoryId: anillosCategory.id!,
        categoryName: anillosCategory.name,
        supplierId: getSupplier(3).id!,
        cost: 4.50,
        price: 11.99,
        stock: 50,
        minStock: 15,
        imageUrl: 'https://images.unsplash.com/photo-1603561591411-07134e71a2a9?w=400',
        active: true
      },
      {
        name: 'Anillo Triple Banda Oro Rosa',
        code: 'ANI-003',
        description: 'Anillo moderno de tres bandas en tono oro rosa',
        categoryId: anillosCategory.id!,
        categoryName: anillosCategory.name,
        supplierId: getSupplier(1).id!,
        cost: 12.00,
        price: 26.99,
        stock: 30,
        minStock: 8,
        imageUrl: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=400',
        active: true
      },
      {
        name: 'Anillo Vintage Piedra Azul',
        code: 'ANI-004',
        description: 'Anillo estilo vintage con piedra azul engastada',
        categoryId: anillosCategory.id!,
        categoryName: anillosCategory.name,
        supplierId: getSupplier(2).id!,
        cost: 18.00,
        price: 38.99,
        stock: 18,
        minStock: 4,
        imageUrl: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=400',
        active: true
      },

      // DIJES Y PENDIENTES (3 productos)
      {
        name: 'Dije Corazón Plata',
        code: 'DIJ-001',
        description: 'Dije en forma de corazón, plata 925',
        categoryId: dijesCategory.id!,
        categoryName: dijesCategory.name,
        supplierId: getSupplier(1).id!,
        cost: 8.50,
        price: 19.99,
        stock: 40,
        minStock: 10,
        imageUrl: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=400',
        active: true
      },
      {
        name: 'Dije Infinito con Cristales',
        code: 'DIJ-002',
        description: 'Pendiente símbolo infinito decorado con cristales',
        categoryId: dijesCategory.id!,
        categoryName: dijesCategory.name,
        supplierId: getSupplier(3).id!,
        cost: 6.00,
        price: 14.99,
        stock: 35,
        minStock: 8,
        imageUrl: 'https://images.unsplash.com/photo-1506630448388-4e683c67ddb0?w=400',
        active: true
      },
      {
        name: 'Dije Árbol de la Vida',
        code: 'DIJ-003',
        description: 'Pendiente decorativo árbol de la vida dorado',
        categoryId: dijesCategory.id!,
        categoryName: dijesCategory.name,
        supplierId: getSupplier(0).id!,
        cost: 7.50,
        price: 17.99,
        stock: 28,
        minStock: 6,
        imageUrl: 'https://images.unsplash.com/photo-1617038260897-41a1f14a8ca0?w=400',
        active: true
      },

      // PIERCINGS (2 productos)
      {
        name: 'Piercing Nariz Circonita',
        code: 'PIE-001',
        description: 'Piercing para nariz con piedra circonita',
        categoryId: piercingsCategory.id!,
        categoryName: piercingsCategory.name,
        supplierId: getSupplier(3).id!,
        cost: 3.50,
        price: 8.99,
        stock: 60,
        minStock: 20,
        imageUrl: 'https://images.unsplash.com/photo-1619450230108-32c4ecd17d3b?w=400',
        active: true
      },
      {
        name: 'Set 6 Piercings Oreja',
        code: 'PIE-002',
        description: 'Pack de 6 piercings variados para oreja',
        categoryId: piercingsCategory.id!,
        categoryName: piercingsCategory.name,
        supplierId: getSupplier(0).id!,
        cost: 5.00,
        price: 12.99,
        stock: 45,
        minStock: 12,
        imageUrl: 'https://images.unsplash.com/photo-1617922001439-4a2e6562f328?w=400',
        active: true
      },

      // BROCHES Y PRENDEDORES (2 productos)
      {
        name: 'Broche Mariposa Esmaltado',
        code: 'BRO-001',
        description: 'Broche decorativo de mariposa con esmalte colorido',
        categoryId: brochesCategory.id!,
        categoryName: brochesCategory.name,
        supplierId: getSupplier(1).id!,
        cost: 6.50,
        price: 15.99,
        stock: 22,
        minStock: 5,
        imageUrl: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=400',
        active: true
      },
      {
        name: 'Prendedor Flor Perlas',
        code: 'BRO-002',
        description: 'Prendedor elegante de flor con perlas sintéticas',
        categoryId: brochesCategory.id!,
        categoryName: brochesCategory.name,
        supplierId: getSupplier(2).id!,
        cost: 9.00,
        price: 21.99,
        stock: 18,
        minStock: 4,
        imageUrl: 'https://images.unsplash.com/photo-1610694955554-07c2e704e013?w=400',
        active: true
      },

      // GEMELOS Y MANCUERNILLAS (2 productos)
      {
        name: 'Gemelos Clásicos Plata',
        code: 'GEM-001',
        description: 'Gemelos para camisa, diseño clásico plateado',
        categoryId: gemelosCategory.id!,
        categoryName: gemelosCategory.name,
        supplierId: getSupplier(2).id!,
        cost: 14.00,
        price: 29.99,
        stock: 20,
        minStock: 5,
        imageUrl: 'https://images.unsplash.com/photo-1608591264863-76c8b0ec5b7e?w=400',
        active: true
      },
      {
        name: 'Mancuernillas Oro Negro',
        code: 'GEM-002',
        description: 'Mancuernillas elegantes en tono negro mate',
        categoryId: gemelosCategory.id!,
        categoryName: gemelosCategory.name,
        supplierId: getSupplier(2).id!,
        cost: 16.50,
        price: 35.99,
        stock: 15,
        minStock: 4,
        imageUrl: 'https://images.unsplash.com/photo-1610694957440-96a5660d5a8f?w=400',
        active: true
      },

      // CHOKERES Y GARGANTILLAS (2 productos)
      {
        name: 'Choker Terciopelo Negro',
        code: 'CHO-001',
        description: 'Gargantilla ajustada de terciopelo con dije',
        categoryId: chokeresCategory.id!,
        categoryName: chokeresCategory.name,
        supplierId: getSupplier(1).id!,
        cost: 5.50,
        price: 13.99,
        stock: 32,
        minStock: 8,
        imageUrl: 'https://images.unsplash.com/photo-1599643477877-530eb83abc8e?w=400',
        active: true
      },
      {
        name: 'Gargantilla Cadena Doble',
        code: 'CHO-002',
        description: 'Choker de cadena doble en dorado',
        categoryId: chokeresCategory.id!,
        categoryName: chokeresCategory.name,
        supplierId: getSupplier(3).id!,
        cost: 7.00,
        price: 16.99,
        stock: 28,
        minStock: 6,
        imageUrl: 'https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=400',
        active: true
      },

      // TOBILLERAS (2 productos)
      {
        name: 'Tobillera Cadena Fina',
        code: 'TOB-001',
        description: 'Tobillera delicada de cadena plateada',
        categoryId: toillerasCategory.id!,
        categoryName: toillerasCategory.name,
        supplierId: getSupplier(1).id!,
        cost: 4.50,
        price: 11.99,
        stock: 38,
        minStock: 10,
        imageUrl: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=400',
        active: true
      },
      {
        name: 'Tobillera Dijes Marinos',
        code: 'TOB-002',
        description: 'Tobillera con dijes de estrellas y conchas',
        categoryId: toillerasCategory.id!,
        categoryName: toillerasCategory.name,
        supplierId: getSupplier(0).id!,
        cost: 6.00,
        price: 14.99,
        stock: 25,
        minStock: 6,
        imageUrl: 'https://images.unsplash.com/photo-1603561596112-0a132b757442?w=400',
        active: true
      },

      // TOPOS Y ARETES PEQUEÑOS (3 productos)
      {
        name: 'Topos Bolita Oro',
        code: 'TOP-001',
        description: 'Aretes pequeños tipo bolita en oro 14k',
        categoryId: toposCategory.id!,
        categoryName: toposCategory.name,
        supplierId: getSupplier(2).id!,
        cost: 22.00,
        price: 48.99,
        stock: 30,
        minStock: 8,
        imageUrl: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=400',
        active: true
      },
      {
        name: 'Topos Cristal Pequeños',
        code: 'TOP-002',
        description: 'Aretes minimalistas con cristal transparente',
        categoryId: toposCategory.id!,
        categoryName: toposCategory.name,
        supplierId: getSupplier(3).id!,
        cost: 5.50,
        price: 13.99,
        stock: 55,
        minStock: 15,
        imageUrl: 'https://images.unsplash.com/photo-1617038260897-41a1f14a8ca0?w=400',
        active: true
      },

      // PASADORES Y ACCESORIOS PARA CABELLO (2 productos)
      {
        name: 'Set 5 Pasadores Perlas',
        code: 'PAS-001',
        description: 'Pack de horquillas decoradas con perlas',
        categoryId: pasadoresCategory.id!,
        categoryName: pasadoresCategory.name,
        supplierId: getSupplier(0).id!,
        cost: 4.00,
        price: 10.99,
        stock: 42,
        minStock: 12,
        imageUrl: 'https://images.unsplash.com/photo-1595777216528-071e0127ccbf?w=400',
        active: true
      },
      {
        name: 'Pinza Cabello Cristales',
        code: 'PAS-002',
        description: 'Pinza grande con aplicaciones de cristales',
        categoryId: pasadoresCategory.id!,
        categoryName: pasadoresCategory.name,
        supplierId: getSupplier(1).id!,
        cost: 6.50,
        price: 15.99,
        stock: 28,
        minStock: 6,
        imageUrl: 'https://images.unsplash.com/photo-1596704017254-9b121068ec31?w=400',
        active: true
      },

      // COLLARES Y CADENAS ELEGANTES (3 productos)
      {
        name: 'Collar Cadena Oro 45cm',
        code: 'COL-001',
        description: 'Cadena fina de oro 18k, 45cm de largo',
        categoryId: collaresCategory.id!,
        categoryName: collaresCategory.name,
        supplierId: getSupplier(2).id!,
        cost: 45.00,
        price: 95.00,
        stock: 12,
        minStock: 3,
        imageUrl: 'https://images.unsplash.com/photo-1599643477877-530eb83abc8e?w=400',
        active: true
      },
      {
        name: 'Collar Perlas Cultivadas',
        code: 'COL-002',
        description: 'Collar elegante de perlas cultivadas',
        categoryId: collaresCategory.id!,
        categoryName: collaresCategory.name,
        supplierId: getSupplier(2).id!,
        cost: 38.00,
        price: 82.99,
        stock: 10,
        minStock: 2,
        imageUrl: 'https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=400',
        active: true
      },
      {
        name: 'Cadena Plata 925 50cm',
        code: 'COL-003',
        description: 'Cadena gruesa de plata esterlina 925',
        categoryId: collaresCategory.id!,
        categoryName: collaresCategory.name,
        supplierId: getSupplier(1).id!,
        cost: 28.00,
        price: 62.99,
        stock: 15,
        minStock: 4,
        imageUrl: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=400',
        active: true
      },

      // ARETES Y PENDIENTES (3 productos)
      {
        name: 'Aretes Largos Borla',
        code: 'ARE-001',
        description: 'Aretes colgantes estilo borla coloridos',
        categoryId: aretesCategory.id!,
        categoryName: aretesCategory.name,
        supplierId: getSupplier(1).id!,
        cost: 8.00,
        price: 18.99,
        stock: 35,
        minStock: 8,
        imageUrl: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=400',
        active: true
      },
      {
        name: 'Aretes Argolla Grandes',
        code: 'ARE-002',
        description: 'Aretes tipo aro grandes dorados',
        categoryId: aretesCategory.id!,
        categoryName: aretesCategory.name,
        supplierId: getSupplier(3).id!,
        cost: 6.50,
        price: 15.99,
        stock: 40,
        minStock: 10,
        imageUrl: 'https://images.unsplash.com/photo-1617922001439-4a2e6562f328?w=400',
        active: true
      },
      {
        name: 'Pendientes Gota Cristal',
        code: 'ARE-003',
        description: 'Aretes elegantes en forma de gota con cristales',
        categoryId: aretesCategory.id!,
        categoryName: aretesCategory.name,
        supplierId: getSupplier(2).id!,
        cost: 12.00,
        price: 26.99,
        stock: 24,
        minStock: 6,
        imageUrl: 'https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=400',
        active: true
      },

      // RELOJES (2 productos)
      {
        name: 'Reloj Análogo Minimalista',
        code: 'REL-001',
        description: 'Reloj de pulsera diseño minimalista plateado',
        categoryId: relojesCategory.id!,
        categoryName: relojesCategory.name,
        supplierId: getSupplier(2).id!,
        cost: 32.00,
        price: 69.99,
        stock: 18,
        minStock: 4,
        imageUrl: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=400',
        active: true
      },
      {
        name: 'Reloj Dorado Elegante',
        code: 'REL-002',
        description: 'Reloj de lujo con correa metálica dorada',
        categoryId: relojesCategory.id!,
        categoryName: relojesCategory.name,
        supplierId: getSupplier(2).id!,
        cost: 42.00,
        price: 89.99,
        stock: 14,
        minStock: 3,
        imageUrl: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=400',
        active: true
      },

      // PULSERAS Y BRAZALETES (3 productos)
      {
        name: 'Pulsera Dijes Plata',
        code: 'PUL-001',
        description: 'Pulsera con múltiples dijes colgantes en plata',
        categoryId: pulserasCategory.id!,
        categoryName: pulserasCategory.name,
        supplierId: getSupplier(1).id!,
        cost: 16.00,
        price: 34.99,
        stock: 22,
        minStock: 5,
        imageUrl: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=400',
        active: true
      },
      {
        name: 'Brazalete Rígido Dorado',
        code: 'PUL-002',
        description: 'Brazalete estilo bangle en tono dorado',
        categoryId: pulserasCategory.id!,
        categoryName: pulserasCategory.name,
        supplierId: getSupplier(2).id!,
        cost: 18.50,
        price: 39.99,
        stock: 20,
        minStock: 5,
        imageUrl: 'https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=400',
        active: true
      },
      {
        name: 'Pulsera Cuero Trenzada',
        code: 'PUL-003',
        description: 'Pulsera casual de cuero trenzado con cierre magnético',
        categoryId: pulserasCategory.id!,
        categoryName: pulserasCategory.name,
        supplierId: getSupplier(0).id!,
        cost: 7.00,
        price: 16.99,
        stock: 45,
        minStock: 12,
        imageUrl: 'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=400',
        active: true
      }
    ];

    this.errorMessage.set('');
    
    try {
      let successCount = 0;
      let errorCount = 0;

      for (const product of sampleProducts) {
        try {
          await this.inventoryService.addProduct(product);
          successCount++;
          console.log(`✅ Producto agregado: ${product.name}`);
        } catch (error) {
          errorCount++;
          console.error(`❌ Error al agregar ${product.name}:`, error);
        }
      }

      console.log(`\n✨ Proceso completado:`);
      console.log(`   ✅ Exitosos: ${successCount}`);
      console.log(`   ❌ Errores: ${errorCount}`);
      alert(`Productos agregados: ${successCount}/${sampleProducts.length}`);
    } catch (error) {
      console.error('💥 Error general:', error);
      this.errorMessage.set('Error al cargar productos de ejemplo');
    }
  }
  // ========================================
  // END TEMPORARY METHOD
  // ========================================
}
