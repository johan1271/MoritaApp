import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CustomerService } from '@core/services/customer.service';
import { Customer } from '@core/models';
import { CustomerListComponent } from './components/customer-list/customer-list.component';
import { CustomerFormComponent } from './components/customer-form/customer-form.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { SearchBoxComponent } from '@shared/components/search-box/search-box.component';
import { DatePickerComponent } from '@shared/components/date-picker/date-picker.component';
import { SelectComponent } from '@shared/components/select/select.component';
import { ConfirmationModalComponent } from '@shared/components/confirmation-modal/confirmation-modal.component';
import { Plus, Trash2 } from 'lucide-angular';

/**
 * Container Component - Manages state and business logic for customers
 */
@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [
    CommonModule,
    CustomerListComponent,
    CustomerFormComponent,
    ButtonComponent,
    SearchBoxComponent,
    DatePickerComponent,
    SelectComponent,
    ConfirmationModalComponent
  ],
  templateUrl: './customers.component.html',
  styleUrl: './customers.component.scss'
})
export class CustomersComponent {
  private customerService = inject(CustomerService);

  // Icons
  PlusIcon = Plus;
  Trash2Icon = Trash2;

  // State signals
  customers = this.customerService.customers$;

  showForm = signal(false);
  loading = signal(false);
  errorMessage = signal('');
  editingCustomer = signal<Customer | null>(null);
  showDeleteModal = signal(false);
  customerToDelete = signal<string | null>(null);
  
  // Filter signals
  searchTerm = signal('');
  filterType = signal<'all' | 'individual' | 'business'>('all');
  activeFilter = signal<'all' | 'active' | 'inactive'>('all');
  dateFilter = signal<string>('');

  // Computed filtered customers
  filteredCustomers = computed(() => {

    let filtered = this.customers();

    // Search filter
    const search = this.searchTerm().toLowerCase();
    if (search) {
      filtered = filtered.filter(customer =>
        customer.name.toLowerCase().includes(search) ||
        customer.email?.toLowerCase().includes(search) ||
        customer.phone?.toLowerCase().includes(search) ||
        customer.taxId?.toLowerCase().includes(search)
      );
    }

    // Type filter
    const type = this.filterType();
    if (type !== 'all') {
      filtered = filtered.filter(customer => customer.type === type);
    }

    // Active filter
    const active = this.activeFilter();
    if (active !== 'all') {
      filtered = filtered.filter(customer =>
        active === 'active' ? customer.active : !customer.active
      );
    }

    // Date filter
    const dateStr = this.dateFilter();
    if (dateStr) {
      const filterDate = new Date(dateStr);
      filtered = filtered.filter(customer => {
        const customerDate = new Date(customer.createdAt);
        return customerDate >= filterDate;
      });
    }

    return filtered;
  });

  toggleForm() {
    this.showForm.update(show => !show);
    if (!this.showForm()) {
      this.editingCustomer.set(null);
    }
  }

  handleEdit(customer: Customer) {
    this.editingCustomer.set(customer);
    this.showForm.set(true);
  }

  handleDelete(id: string) {
    this.customerToDelete.set(id);
    this.showDeleteModal.set(true);
  }

  async onConfirmDelete() {
    const id = this.customerToDelete();
    if (!id) return;

    try {
      this.loading.set(true);
      await this.customerService.deleteCustomer(id);
      this.showDeleteModal.set(false);
      this.customerToDelete.set(null);
    } catch (error: any) {
      this.errorMessage.set(error.message);
    } finally {
      this.loading.set(false);
    }
  }

  onCancelDelete() {
    this.showDeleteModal.set(false);
    this.customerToDelete.set(null);
  }

  async handleSave(customerData: Partial<Customer>) {
    this.loading.set(true);
    this.errorMessage.set('');

    try {
      const editing = this.editingCustomer();
      if (editing && editing.id) {
        await this.customerService.updateCustomer(editing.id, customerData);
      } else {
        await this.customerService.addCustomer({
          ...customerData,
          active: true,
          totalPurchases: 0
        } as Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>);
      }
      this.showForm.set(false);
      this.editingCustomer.set(null);
    } catch (error: any) {
      this.errorMessage.set(error.message || 'Error saving customer');
    } finally {
      this.loading.set(false);
    }
  }

  handleCancel() {
    this.showForm.set(false);
    this.editingCustomer.set(null);
  }

  handleFilterChange(type: 'all' | 'individual' | 'business') {
    this.filterType.set(type);
  }

  onSearchChange(term: string) {
    this.searchTerm.set(term);
  }

  onTypeFilterChange(type: string) {
    this.filterType.set(type as 'all' | 'individual' | 'business');
  }

  onActiveFilterChange(filter: string) {
    this.activeFilter.set(filter as 'all' | 'active' | 'inactive');
  }

  onDateFilterChange(date: string) {
    this.dateFilter.set(date);
  }

  clearFilters() {
    this.searchTerm.set('');
    this.filterType.set('all');
    this.activeFilter.set('all');
    this.dateFilter.set('');
  }

  // ========================================
  // TEMPORARY METHOD - DELETE AFTER USE
  // ========================================
  async seedCustomers() {
    const sampleCustomers = [
      {
        name: 'Juan Pérez González',
        type: 'individual' as const,
        email: 'juan.perez@email.com',
        phone: '+58 412-1234567',
        address: 'Av. Principal, Caracas',
        taxId: 'V-12345678',
        active: true,
        totalPurchases: 2500.50,
        notes: 'Cliente regular'
      },
      {
        name: 'María Rodríguez',
        type: 'individual' as const,
        email: 'maria.rodriguez@gmail.com',
        phone: '+58 424-9876543',
        address: 'Calle 5, Maracaibo',
        taxId: 'V-23456789',
        active: true,
        totalPurchases: 1800.00,
        notes: 'Compras frecuentes'
      },
      {
        name: 'TechSolutions C.A.',
        type: 'business' as const,
        email: 'contacto@techsolutions.com',
        phone: '+58 212-5551234',
        address: 'Centro Empresarial, Valencia',
        taxId: 'J-30123456-7',
        active: true,
        totalPurchases: 15000.00,
        notes: 'Cliente corporativo VIP'
      },
      {
        name: 'Carlos Méndez',
        type: 'individual' as const,
        email: 'carlos.mendez@hotmail.com',
        phone: '+58 414-7778888',
        address: 'Urb. Los Palos Grandes, Caracas',
        taxId: 'V-34567890',
        active: false,
        totalPurchases: 500.00,
        notes: 'Inactivo desde hace 3 meses'
      },
      {
        name: 'Comercial La Estrella',
        type: 'business' as const,
        email: 'ventas@laestrella.com.ve',
        phone: '+58 261-4445555',
        address: 'Zona Industrial, Maracaibo',
        taxId: 'J-31234567-8',
        active: true,
        totalPurchases: 8900.75,
        notes: 'Mayorista'
      },
      {
        name: 'Ana Silva',
        type: 'individual' as const,
        email: 'ana.silva@yahoo.com',
        phone: '+58 426-3332222',
        address: 'Av. Bolívar, Barquisimeto',
        taxId: 'V-45678901',
        active: true,
        totalPurchases: 3200.00,
        notes: 'Cliente desde 2024'
      },
      {
        name: 'Luis Fernández',
        type: 'individual' as const,
        email: 'luis.f@outlook.com',
        phone: '+58 416-9990000',
        address: 'Las Mercedes, Caracas',
        taxId: 'V-56789012',
        active: true,
        totalPurchases: 1200.50,
        notes: ''
      },
      {
        name: 'Inversiones El Progreso',
        type: 'business' as const,
        email: 'admin@elprogreso.com',
        phone: '+58 243-6667777',
        address: 'Centro Comercial, Maracay',
        taxId: 'J-32345678-9',
        active: true,
        totalPurchases: 12500.00,
        notes: 'Pago a 30 días'
      },
      {
        name: 'Patricia Torres',
        type: 'individual' as const,
        email: 'patricia.torres@gmail.com',
        phone: '+58 424-1112233',
        address: 'Altamira, Caracas',
        taxId: 'V-67890123',
        active: true,
        totalPurchases: 4500.25,
        notes: 'Preferencia: envío express'
      },
      {
        name: 'Roberto Díaz',
        type: 'individual' as const,
        email: 'roberto.diaz@email.com',
        phone: '+58 414-5554444',
        address: 'La Candelaria, Caracas',
        taxId: 'V-78901234',
        active: false,
        totalPurchases: 150.00,
        notes: 'Compra ocasional'
      },
      {
        name: 'Distribuidora Andina',
        type: 'business' as const,
        email: 'info@andina.com.ve',
        phone: '+58 274-8889999',
        address: 'Av. Las Américas, Mérida',
        taxId: 'J-33456789-0',
        active: true,
        totalPurchases: 22000.00,
        notes: 'Cliente mayorista regional'
      },
      {
        name: 'Carmen López',
        type: 'individual' as const,
        email: 'carmen.lopez@hotmail.com',
        phone: '+58 412-7776666',
        address: 'Santa Fe, Caracas',
        taxId: 'V-89012345',
        active: true,
        totalPurchases: 980.00,
        notes: ''
      },
      {
        name: 'Supermercado El Ahorro',
        type: 'business' as const,
        email: 'compras@elahorro.com',
        phone: '+58 212-3334444',
        address: 'Av. Francisco de Miranda, Caracas',
        taxId: 'J-34567890-1',
        active: true,
        totalPurchases: 35000.50,
        notes: 'Cliente VIP - Descuento especial'
      },
      {
        name: 'Diego Morales',
        type: 'individual' as const,
        email: 'diego.m@gmail.com',
        phone: '+58 426-2221111',
        address: 'Barrio Unión, Valencia',
        taxId: 'V-90123456',
        active: true,
        totalPurchases: 2100.00,
        notes: 'Pagos en efectivo'
      },
      {
        name: 'Elena Vargas',
        type: 'individual' as const,
        email: 'elena.vargas@outlook.com',
        phone: '+58 414-8887777',
        address: 'El Cafetal, Caracas',
        taxId: 'V-01234567',
        active: true,
        totalPurchases: 5600.75,
        notes: 'Prefiere factura electrónica'
      },
      {
        name: 'Grupo Comercial Delta',
        type: 'business' as const,
        email: 'ventas@delta.com.ve',
        phone: '+58 281-9998888',
        address: 'Zona Industrial, Barcelona',
        taxId: 'J-35678901-2',
        active: true,
        totalPurchases: 18700.00,
        notes: 'Contrato anual'
      },
      {
        name: 'Fernando Castro',
        type: 'individual' as const,
        email: 'fernando.castro@yahoo.com',
        phone: '+58 424-6665555',
        address: 'Los Teques, Miranda',
        taxId: 'V-12345670',
        active: false,
        totalPurchases: 300.00,
        notes: 'No responde llamadas'
      },
      {
        name: 'Gloria Ramírez',
        type: 'individual' as const,
        email: 'gloria.ramirez@email.com',
        phone: '+58 416-3332221',
        address: 'La Florida, Caracas',
        taxId: 'V-23456780',
        active: true,
        totalPurchases: 3800.00,
        notes: 'Cliente recomendado'
      },
      {
        name: 'Importadora Global',
        type: 'business' as const,
        email: 'contacto@global.com.ve',
        phone: '+58 212-1112222',
        address: 'La Castellana, Caracas',
        taxId: 'J-36789012-3',
        active: true,
        totalPurchases: 45000.00,
        notes: 'Importador - Crédito 60 días'
      },
      {
        name: 'Héctor Suárez',
        type: 'individual' as const,
        email: 'hector.suarez@gmail.com',
        phone: '+58 414-4443332',
        address: 'San Bernardino, Caracas',
        taxId: 'V-34567801',
        active: true,
        totalPurchases: 1450.50,
        notes: 'Compras esporádicas'
      }
    ];

    console.log('🚀 Iniciando carga de clientes de ejemplo...');
    this.loading.set(true);

    try {
      let successCount = 0;
      let errorCount = 0;

      for (const customer of sampleCustomers) {
        try {
          await this.customerService.addCustomer(customer);
          successCount++;
          console.log(`✅ Cliente agregado: ${customer.name}`);
        } catch (error) {
          errorCount++;
          console.error(`❌ Error al agregar ${customer.name}:`, error);
        }
      }

      console.log(`\n✨ Proceso completado:`);
      console.log(`   ✅ Exitosos: ${successCount}`);
      console.log(`   ❌ Errores: ${errorCount}`);
      alert(`Clientes agregados: ${successCount}/${sampleCustomers.length}`);
    } catch (error) {
      console.error('💥 Error general:', error);
      this.errorMessage.set('Error al cargar clientes de ejemplo');
    } finally {
      this.loading.set(false);
    }
  }
  // ========================================
  // END TEMPORARY METHOD
  // ========================================
}
