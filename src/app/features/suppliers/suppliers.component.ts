import { Component, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SupplierService } from '@core/services/supplier.service';
import { Supplier } from '@core/models';
import { SupplierListComponent } from './components/supplier-list/supplier-list.component';
import { SupplierFormComponent } from './components/supplier-form/supplier-form.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { SearchBoxComponent } from '@shared/components/search-box/search-box.component';
import { DatePickerComponent } from '@shared/components/date-picker/date-picker.component';
import { SelectComponent } from '@shared/components/select/select.component';
import { ConfirmationModalComponent } from '@shared/components/confirmation-modal/confirmation-modal.component';
import { Plus, Trash2 } from 'lucide-angular';

/**
 * Container Component - Manages state and business logic for suppliers
 */
@Component({
  selector: 'app-suppliers',
  standalone: true,
  imports: [
    CommonModule,
    SupplierListComponent,
    SupplierFormComponent,
    ButtonComponent,
    SearchBoxComponent,
    DatePickerComponent,
    SelectComponent,
    ConfirmationModalComponent
  ],
  templateUrl: './suppliers.component.html',
  styleUrl: './suppliers.component.scss'
})
export class SuppliersComponent {
  private supplierService = inject(SupplierService);

  // Icons
  PlusIcon = Plus;
  Trash2Icon = Trash2;

  // State signals
  suppliers = this.supplierService.suppliers$;
  showForm = signal(false);
  loading = signal(false);
  errorMessage = signal('');
  editingSupplier = signal<Supplier | null>(null);
  showDeleteModal = signal(false);
  supplierToDelete = signal<string | null>(null);
  
  // Filter signals
  searchTerm = signal('');
  activeFilter = signal<'all' | 'active' | 'inactive'>('all');
  dateFilter = signal<string>('');

  // Computed filtered suppliers
  filteredSuppliers = computed(() => {
    let filtered = this.suppliers();

    // Search filter
    const search = this.searchTerm().toLowerCase();
    if (search) {
      filtered = filtered.filter(supplier =>
        supplier.name.toLowerCase().includes(search) ||
        supplier.email?.toLowerCase().includes(search) ||
        supplier.phone?.toLowerCase().includes(search) ||
        supplier.contactPerson?.toLowerCase().includes(search)
      );
    }

    // Active filter
    const active = this.activeFilter();
    if (active !== 'all') {
      filtered = filtered.filter(supplier =>
        active === 'active' ? supplier.active : !supplier.active
      );
    }

    // Date filter
    const dateStr = this.dateFilter();
    if (dateStr) {
      const filterDate = new Date(dateStr);
      filtered = filtered.filter(supplier => {
        const supplierDate = new Date(supplier.createdAt);
        return supplierDate >= filterDate;
      });
    }

    return filtered;
  });

  toggleForm() {
    this.showForm.update(show => !show);
    if (!this.showForm()) {
      this.editingSupplier.set(null);
    }
  }

  handleEdit(supplier: Supplier) {
    this.editingSupplier.set(supplier);
    this.showForm.set(true);
  }

  handleDelete(id: string) {
    this.supplierToDelete.set(id);
    this.showDeleteModal.set(true);
  }

  async onConfirmDelete() {
    const id = this.supplierToDelete();
    if (!id) return;

    try {
      this.loading.set(true);
      await this.supplierService.deleteSupplier(id);
      this.showDeleteModal.set(false);
      this.supplierToDelete.set(null);
    } catch (error: any) {
      this.errorMessage.set(error.message);
    } finally {
      this.loading.set(false);
    }
  }

  onCancelDelete() {
    this.showDeleteModal.set(false);
    this.supplierToDelete.set(null);
  }

  async handleSave(supplierData: Partial<Supplier>) {
    this.loading.set(true);
    this.errorMessage.set('');

    try {
      const editing = this.editingSupplier();
      if (editing && editing.id) {
        await this.supplierService.updateSupplier(editing.id, supplierData);
      } else {
        await this.supplierService.addSupplier({
          ...supplierData,
          active: true
        } as Omit<Supplier, 'id' | 'createdAt' | 'updatedAt'>);
      }
      this.showForm.set(false);
      this.editingSupplier.set(null);
    } catch (error: any) {
      this.errorMessage.set(error.message || 'Error al guardar el proveedor');
    } finally {
      this.loading.set(false);
    }
  }

  handleCancel() {
    this.showForm.set(false);
    this.editingSupplier.set(null);
  }

  onSearchChange(term: string) {
    this.searchTerm.set(term);
  }

  onActiveFilterChange(filter: string) {
    this.activeFilter.set(filter as 'all' | 'active' | 'inactive');
  }

  onDateFilterChange(date: string) {
    this.dateFilter.set(date);
  }

  clearFilters() {
    this.searchTerm.set('');
    this.activeFilter.set('all');
    this.dateFilter.set('');
  }

  // ========================================
  // TEMPORARY METHOD - DELETE AFTER USE
  // ========================================
  async seedSuppliers() {
    const sampleSuppliers = [
      {
        name: 'TEMU',
        email: 'support@temu.com',
        phone: '+1-888-500-8368',
        address: '131 Dartmouth Street, 3rd Floor, Boston, MA 02116, USA',
        contactPerson: 'International Sales Team',
        website: 'https://www.temu.com',
        taxId: 'US-TEMU-2022',
        paymentTerms: 'Prepago con tarjeta',
        notes: 'Marketplace global con envíos internacionales. Productos económicos de China. Tiempos de entrega: 7-15 días.',
        active: true
      },
      {
        name: 'SHEIN',
        email: 'service@shein.com',
        phone: '+1-844-802-2500',
        address: '7-5 Fonthill Road, Finsbury Park, London N4 3HF, UK',
        contactPerson: 'Global Supplier Relations',
        website: 'https://www.shein.com',
        taxId: 'UK-SHEIN-2008',
        paymentTerms: 'Pago anticipado online',
        notes: 'Especializado en moda y accesorios. Inventario masivo con actualizaciones diarias. Envíos express disponibles.',
        active: true
      },
      {
        name: 'AMAZON',
        email: 'seller-performance@amazon.com',
        phone: '+1-866-216-1072',
        address: '410 Terry Avenue North, Seattle, WA 98109, USA',
        contactPerson: 'Amazon Business Team',
        website: 'https://www.amazon.com',
        taxId: 'US-AMZN-1994',
        paymentTerms: 'Términos variables según vendedor',
        notes: 'Mayor marketplace del mundo. Amazon Business para compras corporativas. Programa Prime para envíos rápidos.',
        active: true
      },
      {
        name: 'ALIEXPRESS',
        email: 'wholesale@aliexpress.com',
        phone: '+86-571-8502-2088',
        address: '969 West Wen Yi Road, Yu Hang District, Hangzhou, Zhejiang, China',
        contactPerson: 'Wholesale Department',
        website: 'https://www.aliexpress.com',
        taxId: 'CN-ALIEXP-2010',
        paymentTerms: 'Pago protegido AliExpress',
        notes: 'Plataforma B2C de Alibaba. Amplia variedad de productos. Protección del comprador. Envíos globales desde China.',
        active: true
      }
    ];

    console.log('🚀 Iniciando carga de proveedores...');
    this.loading.set(true);

    try {
      let successCount = 0;
      let errorCount = 0;

      for (const supplier of sampleSuppliers) {
        try {
          await this.supplierService.addSupplier(supplier);
          successCount++;
          console.log(`✅ Proveedor agregado: ${supplier.name}`);
        } catch (error) {
          errorCount++;
          console.error(`❌ Error al agregar ${supplier.name}:`, error);
        }
      }

      console.log(`\n✨ Proceso completado:`);
      console.log(`   ✅ Exitosos: ${successCount}`);
      console.log(`   ❌ Errores: ${errorCount}`);
      alert(`Proveedores agregados: ${successCount}/${sampleSuppliers.length}`);
    } catch (error) {
      console.error('💥 Error general:', error);
      this.errorMessage.set('Error al cargar proveedores de ejemplo');
    } finally {
      this.loading.set(false);
    }
  }
  // ========================================
  // END TEMPORARY METHOD
  // ========================================
}
